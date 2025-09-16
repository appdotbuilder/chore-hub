import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable } from '../db/schema';
import { type JoinHouseholdInput } from '../schema';
import { joinHousehold } from '../handlers/join_household';
import { eq, and } from 'drizzle-orm';

describe('joinHousehold', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUser: any;
  let testHousehold: any;
  let testCreator: any;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'creator@test.com',
          name: 'Creator User',
          avatar_url: null
        },
        {
          email: 'joiner@test.com',
          name: 'Joining User',
          avatar_url: null
        }
      ])
      .returning()
      .execute();

    testCreator = users[0];
    testUser = users[1];

    // Create test household
    const households = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A household for testing',
        invite_code: 'TEST123',
        created_by: testCreator.id
      })
      .returning()
      .execute();

    testHousehold = households[0];

    // Add creator as admin member
    await db.insert(householdMembersTable)
      .values({
        household_id: testHousehold.id,
        user_id: testCreator.id,
        role: 'admin'
      })
      .execute();
  });

  it('should successfully join a household with valid invite code', async () => {
    const input: JoinHouseholdInput = {
      invite_code: 'TEST123',
      user_id: testUser.id
    };

    const result = await joinHousehold(input);

    // Verify returned data
    expect(result.id).toBeDefined();
    expect(result.household_id).toEqual(testHousehold.id);
    expect(result.user_id).toEqual(testUser.id);
    expect(result.role).toEqual('member');
    expect(result.joined_at).toBeInstanceOf(Date);
  });

  it('should save membership to database', async () => {
    const input: JoinHouseholdInput = {
      invite_code: 'TEST123',
      user_id: testUser.id
    };

    await joinHousehold(input);

    // Verify in database
    const members = await db.select()
      .from(householdMembersTable)
      .where(and(
        eq(householdMembersTable.household_id, testHousehold.id),
        eq(householdMembersTable.user_id, testUser.id)
      ))
      .execute();

    expect(members).toHaveLength(1);
    expect(members[0].household_id).toEqual(testHousehold.id);
    expect(members[0].user_id).toEqual(testUser.id);
    expect(members[0].role).toEqual('member');
    expect(members[0].joined_at).toBeInstanceOf(Date);
  });

  it('should throw error for invalid invite code', async () => {
    const input: JoinHouseholdInput = {
      invite_code: 'INVALID',
      user_id: testUser.id
    };

    await expect(joinHousehold(input)).rejects.toThrow(/invalid invite code/i);
  });

  it('should throw error if user is already a member', async () => {
    // First join
    const input: JoinHouseholdInput = {
      invite_code: 'TEST123',
      user_id: testUser.id
    };

    await joinHousehold(input);

    // Try to join again
    await expect(joinHousehold(input)).rejects.toThrow(/already a member/i);
  });

  it('should allow different users to join the same household', async () => {
    // Create another user
    const anotherUser = await db.insert(usersTable)
      .values({
        email: 'another@test.com',
        name: 'Another User',
        avatar_url: null
      })
      .returning()
      .execute();

    // Join first user
    await joinHousehold({
      invite_code: 'TEST123',
      user_id: testUser.id
    });

    // Join second user
    const result = await joinHousehold({
      invite_code: 'TEST123',
      user_id: anotherUser[0].id
    });

    expect(result.user_id).toEqual(anotherUser[0].id);
    expect(result.household_id).toEqual(testHousehold.id);

    // Verify both members exist in database
    const allMembers = await db.select()
      .from(householdMembersTable)
      .where(eq(householdMembersTable.household_id, testHousehold.id))
      .execute();

    expect(allMembers).toHaveLength(3); // Creator + 2 joined users
  });

  it('should handle multiple households with different invite codes', async () => {
    // Create another household
    const anotherHousehold = await db.insert(householdsTable)
      .values({
        name: 'Another Household',
        description: null,
        invite_code: 'DIFF456',
        created_by: testCreator.id
      })
      .returning()
      .execute();

    // Join first household
    await joinHousehold({
      invite_code: 'TEST123',
      user_id: testUser.id
    });

    // Join second household with different code
    const result = await joinHousehold({
      invite_code: 'DIFF456',
      user_id: testUser.id
    });

    expect(result.household_id).toEqual(anotherHousehold[0].id);

    // Verify user is member of both households
    const userMemberships = await db.select()
      .from(householdMembersTable)
      .where(eq(householdMembersTable.user_id, testUser.id))
      .execute();

    expect(userMemberships).toHaveLength(2);
  });
});