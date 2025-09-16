import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable } from '../db/schema';
import { type GetUserHouseholdsInput } from '../schema';
import { getUserHouseholds } from '../handlers/get_user_households';

describe('getUserHouseholds', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all households for a user', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test households
    const householdResults = await db.insert(householdsTable)
      .values([
        {
          name: 'First Household',
          description: 'First test household',
          invite_code: 'FIRST123',
          created_by: userId
        },
        {
          name: 'Second Household',
          description: null,
          invite_code: 'SECOND123',
          created_by: userId
        }
      ])
      .returning()
      .execute();

    // Add user as member to both households
    await db.insert(householdMembersTable)
      .values([
        {
          household_id: householdResults[0].id,
          user_id: userId,
          role: 'admin'
        },
        {
          household_id: householdResults[1].id,
          user_id: userId,
          role: 'member'
        }
      ])
      .execute();

    const input: GetUserHouseholdsInput = { user_id: userId };
    const result = await getUserHouseholds(input);

    expect(result).toHaveLength(2);
    
    // Find households in result
    const firstHousehold = result.find(h => h.name === 'First Household');
    const secondHousehold = result.find(h => h.name === 'Second Household');

    expect(firstHousehold).toBeDefined();
    expect(firstHousehold?.description).toEqual('First test household');
    expect(firstHousehold?.invite_code).toEqual('FIRST123');
    expect(firstHousehold?.created_by).toEqual(userId);
    expect(firstHousehold?.id).toBeDefined();
    expect(firstHousehold?.created_at).toBeInstanceOf(Date);

    expect(secondHousehold).toBeDefined();
    expect(secondHousehold?.description).toBeNull();
    expect(secondHousehold?.invite_code).toEqual('SECOND123');
    expect(secondHousehold?.created_by).toEqual(userId);
  });

  it('should return empty array when user has no households', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    const input: GetUserHouseholdsInput = { user_id: userId };
    const result = await getUserHouseholds(input);

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('should only return households where user is a member', async () => {
    // Create two test users
    const userResults = await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          avatar_url: null
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          avatar_url: null
        }
      ])
      .returning()
      .execute();
    const user1Id = userResults[0].id;
    const user2Id = userResults[1].id;

    // Create households
    const householdResults = await db.insert(householdsTable)
      .values([
        {
          name: 'User 1 Household',
          description: 'Only for user 1',
          invite_code: 'USER1123',
          created_by: user1Id
        },
        {
          name: 'User 2 Household',
          description: 'Only for user 2',
          invite_code: 'USER2123',
          created_by: user2Id
        },
        {
          name: 'Shared Household',
          description: 'For both users',
          invite_code: 'SHARED123',
          created_by: user1Id
        }
      ])
      .returning()
      .execute();

    // Add memberships
    await db.insert(householdMembersTable)
      .values([
        {
          household_id: householdResults[0].id,
          user_id: user1Id,
          role: 'admin'
        },
        {
          household_id: householdResults[1].id,
          user_id: user2Id,
          role: 'admin'
        },
        {
          household_id: householdResults[2].id,
          user_id: user1Id,
          role: 'admin'
        },
        {
          household_id: householdResults[2].id,
          user_id: user2Id,
          role: 'member'
        }
      ])
      .execute();

    // Test user 1 households
    const user1Input: GetUserHouseholdsInput = { user_id: user1Id };
    const user1Result = await getUserHouseholds(user1Input);

    expect(user1Result).toHaveLength(2);
    const user1HouseholdNames = user1Result.map(h => h.name);
    expect(user1HouseholdNames).toContain('User 1 Household');
    expect(user1HouseholdNames).toContain('Shared Household');
    expect(user1HouseholdNames).not.toContain('User 2 Household');

    // Test user 2 households
    const user2Input: GetUserHouseholdsInput = { user_id: user2Id };
    const user2Result = await getUserHouseholds(user2Input);

    expect(user2Result).toHaveLength(2);
    const user2HouseholdNames = user2Result.map(h => h.name);
    expect(user2HouseholdNames).toContain('User 2 Household');
    expect(user2HouseholdNames).toContain('Shared Household');
    expect(user2HouseholdNames).not.toContain('User 1 Household');
  });

  it('should return households with correct data types', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test household
    const householdResult = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'Test description',
        invite_code: 'TEST123',
        created_by: userId
      })
      .returning()
      .execute();

    // Add user as member
    await db.insert(householdMembersTable)
      .values({
        household_id: householdResult[0].id,
        user_id: userId,
        role: 'admin'
      })
      .execute();

    const input: GetUserHouseholdsInput = { user_id: userId };
    const result = await getUserHouseholds(input);

    expect(result).toHaveLength(1);
    const household = result[0];

    // Verify types
    expect(typeof household.id).toBe('number');
    expect(typeof household.name).toBe('string');
    expect(typeof household.description).toBe('string');
    expect(typeof household.invite_code).toBe('string');
    expect(typeof household.created_by).toBe('number');
    expect(household.created_at).toBeInstanceOf(Date);
    expect(household.updated_at).toBeInstanceOf(Date);
  });
});