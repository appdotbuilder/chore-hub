import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable } from '../db/schema';
import { getHouseholdMembers } from '../handlers/get_household_members';

describe('getHouseholdMembers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for household with no members', async () => {
    // Create a user and household
    const user = await db.insert(usersTable)
      .values({
        email: 'creator@test.com',
        name: 'Creator User'
      })
      .returning()
      .execute();

    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        invite_code: 'ABC123',
        created_by: user[0].id
      })
      .returning()
      .execute();

    const result = await getHouseholdMembers(household[0].id);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return household members with correct structure', async () => {
    // Create users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'admin@test.com',
          name: 'Admin User',
          avatar_url: 'https://example.com/admin.jpg'
        },
        {
          email: 'member@test.com',
          name: 'Member User',
          avatar_url: null
        }
      ])
      .returning()
      .execute();

    // Create household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A test household',
        invite_code: 'DEF456',
        created_by: users[0].id
      })
      .returning()
      .execute();

    // Add members to household
    const members = await db.insert(householdMembersTable)
      .values([
        {
          household_id: household[0].id,
          user_id: users[0].id,
          role: 'admin'
        },
        {
          household_id: household[0].id,
          user_id: users[1].id,
          role: 'member'
        }
      ])
      .returning()
      .execute();

    const result = await getHouseholdMembers(household[0].id);

    expect(result).toHaveLength(2);
    
    // Verify structure of first member
    const adminMember = result.find(m => m.role === 'admin');
    expect(adminMember).toBeDefined();
    expect(adminMember!.id).toBeDefined();
    expect(adminMember!.household_id).toEqual(household[0].id);
    expect(adminMember!.user_id).toEqual(users[0].id);
    expect(adminMember!.role).toEqual('admin');
    expect(adminMember!.joined_at).toBeInstanceOf(Date);

    // Verify structure of second member
    const regularMember = result.find(m => m.role === 'member');
    expect(regularMember).toBeDefined();
    expect(regularMember!.id).toBeDefined();
    expect(regularMember!.household_id).toEqual(household[0].id);
    expect(regularMember!.user_id).toEqual(users[1].id);
    expect(regularMember!.role).toEqual('member');
    expect(regularMember!.joined_at).toBeInstanceOf(Date);
  });

  it('should only return members of the specified household', async () => {
    // Create users
    const users = await db.insert(usersTable)
      .values([
        { email: 'user1@test.com', name: 'User 1' },
        { email: 'user2@test.com', name: 'User 2' },
        { email: 'user3@test.com', name: 'User 3' }
      ])
      .returning()
      .execute();

    // Create two households
    const households = await db.insert(householdsTable)
      .values([
        {
          name: 'Household 1',
          invite_code: 'HH1123',
          created_by: users[0].id
        },
        {
          name: 'Household 2',
          invite_code: 'HH2456',
          created_by: users[1].id
        }
      ])
      .returning()
      .execute();

    // Add members to both households
    await db.insert(householdMembersTable)
      .values([
        // Household 1 members
        {
          household_id: households[0].id,
          user_id: users[0].id,
          role: 'admin'
        },
        {
          household_id: households[0].id,
          user_id: users[1].id,
          role: 'member'
        },
        // Household 2 members
        {
          household_id: households[1].id,
          user_id: users[1].id,
          role: 'admin'
        },
        {
          household_id: households[1].id,
          user_id: users[2].id,
          role: 'member'
        }
      ])
      .execute();

    // Query household 1 members
    const household1Members = await getHouseholdMembers(households[0].id);
    expect(household1Members).toHaveLength(2);
    household1Members.forEach(member => {
      expect(member.household_id).toEqual(households[0].id);
    });

    // Query household 2 members
    const household2Members = await getHouseholdMembers(households[1].id);
    expect(household2Members).toHaveLength(2);
    household2Members.forEach(member => {
      expect(member.household_id).toEqual(households[1].id);
    });

    // Verify no cross-contamination
    const household1UserIds = household1Members.map(m => m.user_id).sort();
    const household2UserIds = household2Members.map(m => m.user_id).sort();
    expect(household1UserIds).toEqual([users[0].id, users[1].id].sort());
    expect(household2UserIds).toEqual([users[1].id, users[2].id].sort());
  });

  it('should return empty array for non-existent household', async () => {
    const nonExistentHouseholdId = 99999;
    
    const result = await getHouseholdMembers(nonExistentHouseholdId);
    
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle different member roles correctly', async () => {
    // Create users
    const users = await db.insert(usersTable)
      .values([
        { email: 'admin1@test.com', name: 'Admin 1' },
        { email: 'admin2@test.com', name: 'Admin 2' },
        { email: 'member1@test.com', name: 'Member 1' },
        { email: 'member2@test.com', name: 'Member 2' }
      ])
      .returning()
      .execute();

    // Create household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Multi-role Household',
        invite_code: 'MULTI1',
        created_by: users[0].id
      })
      .returning()
      .execute();

    // Add members with different roles
    await db.insert(householdMembersTable)
      .values([
        {
          household_id: household[0].id,
          user_id: users[0].id,
          role: 'admin'
        },
        {
          household_id: household[0].id,
          user_id: users[1].id,
          role: 'admin'
        },
        {
          household_id: household[0].id,
          user_id: users[2].id,
          role: 'member'
        },
        {
          household_id: household[0].id,
          user_id: users[3].id,
          role: 'member'
        }
      ])
      .execute();

    const result = await getHouseholdMembers(household[0].id);

    expect(result).toHaveLength(4);
    
    const adminMembers = result.filter(m => m.role === 'admin');
    const regularMembers = result.filter(m => m.role === 'member');
    
    expect(adminMembers).toHaveLength(2);
    expect(regularMembers).toHaveLength(2);
    
    // Verify all members have correct household_id
    result.forEach(member => {
      expect(member.household_id).toEqual(household[0].id);
      expect(['admin', 'member']).toContain(member.role);
    });
  });
});