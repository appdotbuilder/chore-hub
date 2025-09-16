import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable } from '../db/schema';
import { type CreateHouseholdInput } from '../schema';
import { createHousehold } from '../handlers/create_household';
import { eq } from 'drizzle-orm';

describe('createHousehold', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a household with all required fields', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const user = userResult[0];

    const input: CreateHouseholdInput = {
      name: 'Smith Family Home',
      description: 'Our family household workspace',
      created_by: user.id
    };

    const result = await createHousehold(input);

    // Validate returned household
    expect(result.name).toEqual('Smith Family Home');
    expect(result.description).toEqual('Our family household workspace');
    expect(result.created_by).toEqual(user.id);
    expect(result.id).toBeDefined();
    expect(result.invite_code).toBeDefined();
    expect(result.invite_code.length).toEqual(8);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a household with null description', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const user = userResult[0];

    const input: CreateHouseholdInput = {
      name: 'Simple Household',
      description: null,
      created_by: user.id
    };

    const result = await createHousehold(input);

    expect(result.name).toEqual('Simple Household');
    expect(result.description).toBeNull();
    expect(result.created_by).toEqual(user.id);
  });

  it('should save household to database', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const user = userResult[0];

    const input: CreateHouseholdInput = {
      name: 'Database Test House',
      description: 'Testing database persistence',
      created_by: user.id
    };

    const result = await createHousehold(input);

    // Query database to verify household was saved
    const households = await db.select()
      .from(householdsTable)
      .where(eq(householdsTable.id, result.id))
      .execute();

    expect(households).toHaveLength(1);
    expect(households[0].name).toEqual('Database Test House');
    expect(households[0].description).toEqual('Testing database persistence');
    expect(households[0].created_by).toEqual(user.id);
    expect(households[0].invite_code).toEqual(result.invite_code);
  });

  it('should automatically add creator as admin member', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'creator@example.com',
        name: 'Creator User',
        avatar_url: null
      })
      .returning()
      .execute();
    const user = userResult[0];

    const input: CreateHouseholdInput = {
      name: 'Admin Test House',
      description: 'Testing auto admin membership',
      created_by: user.id
    };

    const result = await createHousehold(input);

    // Query database to verify creator was added as admin member
    const memberships = await db.select()
      .from(householdMembersTable)
      .where(eq(householdMembersTable.household_id, result.id))
      .execute();

    expect(memberships).toHaveLength(1);
    expect(memberships[0].user_id).toEqual(user.id);
    expect(memberships[0].household_id).toEqual(result.id);
    expect(memberships[0].role).toEqual('admin');
    expect(memberships[0].joined_at).toBeInstanceOf(Date);
  });

  it('should generate unique invite codes', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    const user = userResult[0];

    const input: CreateHouseholdInput = {
      name: 'Unique Code House',
      description: 'Testing unique invite codes',
      created_by: user.id
    };

    // Create two households and verify different invite codes
    const household1 = await createHousehold(input);
    const household2 = await createHousehold({
      ...input,
      name: 'Another House'
    });

    expect(household1.invite_code).not.toEqual(household2.invite_code);
    expect(household1.invite_code.length).toEqual(8);
    expect(household2.invite_code.length).toEqual(8);
  });

  it('should handle foreign key constraint with non-existent user', async () => {
    const input: CreateHouseholdInput = {
      name: 'Invalid User House',
      description: 'Testing with non-existent user',
      created_by: 99999 // Non-existent user ID
    };

    await expect(createHousehold(input)).rejects.toThrow(/violates foreign key constraint/i);
  });
});