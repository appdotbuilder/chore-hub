import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable } from '../db/schema';
import { type UpdateHouseholdInput } from '../schema';
import { updateHousehold } from '../handlers/update_household';
import { eq } from 'drizzle-orm';

// Test users for creating households
const testUser = {
  email: 'user@example.com',
  name: 'Test User',
  avatar_url: null
};

// Test household data
const testHousehold = {
  name: 'Original Household',
  description: 'Original description',
  invite_code: 'ORIG123',
  created_by: 1
};

describe('updateHousehold', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let userId: number;
  let householdId: number;

  beforeEach(async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    userId = userResult[0].id;

    // Create test household
    const householdResult = await db.insert(householdsTable)
      .values({
        ...testHousehold,
        created_by: userId
      })
      .returning()
      .execute();
    householdId = householdResult[0].id;
  });

  it('should update household name only', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId,
      name: 'Updated Household Name'
    };

    const result = await updateHousehold(input);

    expect(result.id).toEqual(householdId);
    expect(result.name).toEqual('Updated Household Name');
    expect(result.description).toEqual('Original description'); // Should remain unchanged
    expect(result.invite_code).toEqual('ORIG123');
    expect(result.created_by).toEqual(userId);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update household description only', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId,
      description: 'New description for the household'
    };

    const result = await updateHousehold(input);

    expect(result.id).toEqual(householdId);
    expect(result.name).toEqual('Original Household'); // Should remain unchanged
    expect(result.description).toEqual('New description for the household');
    expect(result.invite_code).toEqual('ORIG123');
    expect(result.created_by).toEqual(userId);
  });

  it('should update both name and description', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId,
      name: 'Completely New Name',
      description: 'Completely new description'
    };

    const result = await updateHousehold(input);

    expect(result.id).toEqual(householdId);
    expect(result.name).toEqual('Completely New Name');
    expect(result.description).toEqual('Completely new description');
    expect(result.invite_code).toEqual('ORIG123');
    expect(result.created_by).toEqual(userId);
  });

  it('should set description to null', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId,
      description: null
    };

    const result = await updateHousehold(input);

    expect(result.id).toEqual(householdId);
    expect(result.name).toEqual('Original Household');
    expect(result.description).toBeNull();
    expect(result.invite_code).toEqual('ORIG123');
    expect(result.created_by).toEqual(userId);
  });

  it('should save changes to database', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId,
      name: 'Database Test Name',
      description: 'Database test description'
    };

    await updateHousehold(input);

    // Query database directly to verify changes
    const households = await db.select()
      .from(householdsTable)
      .where(eq(householdsTable.id, householdId))
      .execute();

    expect(households).toHaveLength(1);
    expect(households[0].name).toEqual('Database Test Name');
    expect(households[0].description).toEqual('Database test description');
    expect(households[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update the updated_at timestamp', async () => {
    // Get original timestamp
    const originalHousehold = await db.select()
      .from(householdsTable)
      .where(eq(householdsTable.id, householdId))
      .execute();

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdateHouseholdInput = {
      id: householdId,
      name: 'Timestamp Test'
    };

    const result = await updateHousehold(input);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalHousehold[0].updated_at.getTime());
  });

  it('should throw error for non-existent household', async () => {
    const input: UpdateHouseholdInput = {
      id: 99999, // Non-existent ID
      name: 'Should fail'
    };

    await expect(updateHousehold(input)).rejects.toThrow(/household with id 99999 not found/i);
  });

  it('should handle update with no optional fields provided', async () => {
    const input: UpdateHouseholdInput = {
      id: householdId
      // No optional fields provided
    };

    const result = await updateHousehold(input);

    // Should return the household with unchanged data but updated timestamp
    expect(result.id).toEqual(householdId);
    expect(result.name).toEqual('Original Household');
    expect(result.description).toEqual('Original description');
    expect(result.invite_code).toEqual('ORIG123');
    expect(result.created_by).toEqual(userId);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should handle household with null description being updated', async () => {
    // Create household with null description
    const householdWithNullDesc = await db.insert(householdsTable)
      .values({
        name: 'Null Desc Household',
        description: null,
        invite_code: 'NULL123',
        created_by: userId
      })
      .returning()
      .execute();

    const input: UpdateHouseholdInput = {
      id: householdWithNullDesc[0].id,
      description: 'Now has description'
    };

    const result = await updateHousehold(input);

    expect(result.description).toEqual('Now has description');
    expect(result.name).toEqual('Null Desc Household');
  });
});