import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable, choresTable } from '../db/schema';
import { type CreateChoreInput } from '../schema';
import { createChore } from '../handlers/create_chore';
import { eq, and } from 'drizzle-orm';

describe('createChore', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  const createTestUser = async (email: string = 'test@example.com', name: string = 'Test User') => {
    const result = await db.insert(usersTable)
      .values({ email, name, avatar_url: null })
      .returning()
      .execute();
    return result[0];
  };

  const createTestHousehold = async (createdBy: number, name: string = 'Test Household') => {
    // Generate unique invite code to avoid conflicts
    const inviteCode = `TEST${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const result = await db.insert(householdsTable)
      .values({ 
        name, 
        description: null, 
        invite_code: inviteCode, 
        created_by: createdBy 
      })
      .returning()
      .execute();
    return result[0];
  };

  const addHouseholdMember = async (householdId: number, userId: number, role: 'admin' | 'member' = 'member') => {
    await db.insert(householdMembersTable)
      .values({ household_id: householdId, user_id: userId, role })
      .execute();
  };

  it('should create a chore with all required fields', async () => {
    // Setup test data
    const user = await createTestUser();
    const household = await createTestHousehold(user.id);
    await addHouseholdMember(household.id, user.id, 'admin');

    const choreInput: CreateChoreInput = {
      title: 'Test Chore',
      description: 'A chore for testing',
      household_id: household.id,
      assigned_to: user.id,
      created_by: user.id,
      status: 'to_do',
      due_date: new Date('2024-12-31'),
      priority: 'high'
    };

    const result = await createChore(choreInput);

    // Verify all fields
    expect(result.id).toBeDefined();
    expect(result.title).toEqual('Test Chore');
    expect(result.description).toEqual('A chore for testing');
    expect(result.household_id).toEqual(household.id);
    expect(result.assigned_to).toEqual(user.id);
    expect(result.created_by).toEqual(user.id);
    expect(result.status).toEqual('to_do');
    expect(result.due_date).toEqual(new Date('2024-12-31'));
    expect(result.priority).toEqual('high');
    expect(result.order_index).toEqual(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a chore with minimal fields and defaults', async () => {
    const user = await createTestUser();
    const household = await createTestHousehold(user.id);
    await addHouseholdMember(household.id, user.id);

    const choreInput: CreateChoreInput = {
      title: 'Minimal Chore',
      description: null,
      household_id: household.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    };

    const result = await createChore(choreInput);

    expect(result.title).toEqual('Minimal Chore');
    expect(result.description).toBeNull();
    expect(result.assigned_to).toBeNull();
    expect(result.status).toEqual('to_do');
    expect(result.due_date).toBeNull();
    expect(result.priority).toEqual('medium');
    expect(result.order_index).toEqual(0);
  });

  it('should save chore to database', async () => {
    const user = await createTestUser();
    const household = await createTestHousehold(user.id);
    await addHouseholdMember(household.id, user.id);

    const choreInput: CreateChoreInput = {
      title: 'Database Test Chore',
      description: 'Testing database persistence',
      household_id: household.id,
      assigned_to: user.id,
      created_by: user.id,
      status: 'in_progress',
      due_date: new Date('2024-06-15'),
      priority: 'low'
    };

    const result = await createChore(choreInput);

    // Query database to verify chore was saved
    const savedChore = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, result.id))
      .execute();

    expect(savedChore).toHaveLength(1);
    expect(savedChore[0].title).toEqual('Database Test Chore');
    expect(savedChore[0].description).toEqual('Testing database persistence');
    expect(savedChore[0].household_id).toEqual(household.id);
    expect(savedChore[0].assigned_to).toEqual(user.id);
    expect(savedChore[0].created_by).toEqual(user.id);
    expect(savedChore[0].status).toEqual('in_progress');
    expect(savedChore[0].due_date).toEqual(new Date('2024-06-15'));
    expect(savedChore[0].priority).toEqual('low');
  });

  it('should calculate correct order_index for first chore', async () => {
    const user = await createTestUser();
    const household = await createTestHousehold(user.id);
    await addHouseholdMember(household.id, user.id);

    const choreInput: CreateChoreInput = {
      title: 'First Chore',
      description: null,
      household_id: household.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    };

    const result = await createChore(choreInput);
    expect(result.order_index).toEqual(0);
  });

  it('should calculate correct order_index for subsequent chores', async () => {
    const user = await createTestUser();
    const household = await createTestHousehold(user.id);
    await addHouseholdMember(household.id, user.id);

    // Create first chore
    const firstChore = await createChore({
      title: 'First Chore',
      description: null,
      household_id: household.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    });

    // Create second chore
    const secondChore = await createChore({
      title: 'Second Chore',
      description: null,
      household_id: household.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    });

    expect(firstChore.order_index).toEqual(0);
    expect(secondChore.order_index).toEqual(1);
  });

  it('should handle order_index correctly across different households', async () => {
    const user = await createTestUser();
    const household1 = await createTestHousehold(user.id, 'Household 1');
    const household2 = await createTestHousehold(user.id, 'Household 2');
    
    await addHouseholdMember(household1.id, user.id);
    await addHouseholdMember(household2.id, user.id);

    // Create chore in first household
    const chore1 = await createChore({
      title: 'Household 1 Chore',
      description: null,
      household_id: household1.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    });

    // Create chore in second household
    const chore2 = await createChore({
      title: 'Household 2 Chore',
      description: null,
      household_id: household2.id,
      assigned_to: null,
      created_by: user.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    });

    // Both should have order_index 0 since they're in different households
    expect(chore1.order_index).toEqual(0);
    expect(chore2.order_index).toEqual(0);
  });

  it('should throw error when user is not a household member', async () => {
    const creator = await createTestUser('creator@example.com', 'Creator');
    const outsider = await createTestUser('outsider@example.com', 'Outsider');
    const household = await createTestHousehold(creator.id);
    
    // Only add creator as member, not outsider
    await addHouseholdMember(household.id, creator.id);

    const choreInput: CreateChoreInput = {
      title: 'Unauthorized Chore',
      description: null,
      household_id: household.id,
      assigned_to: null,
      created_by: outsider.id, // Outsider trying to create chore
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    };

    await expect(createChore(choreInput)).rejects.toThrow(/not a member of this household/i);
  });

  it('should throw error when assigned user is not a household member', async () => {
    const creator = await createTestUser('creator@example.com', 'Creator');
    const outsider = await createTestUser('outsider@example.com', 'Outsider');
    const household = await createTestHousehold(creator.id);
    
    // Only add creator as member
    await addHouseholdMember(household.id, creator.id);

    const choreInput: CreateChoreInput = {
      title: 'Invalid Assignment',
      description: null,
      household_id: household.id,
      assigned_to: outsider.id, // Trying to assign to non-member
      created_by: creator.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    };

    await expect(createChore(choreInput)).rejects.toThrow(/Assigned user is not a member of this household/i);
  });

  it('should allow assigning chore to another household member', async () => {
    const creator = await createTestUser('creator@example.com', 'Creator');
    const assignee = await createTestUser('assignee@example.com', 'Assignee');
    const household = await createTestHousehold(creator.id);
    
    // Add both users as household members
    await addHouseholdMember(household.id, creator.id, 'admin');
    await addHouseholdMember(household.id, assignee.id, 'member');

    const choreInput: CreateChoreInput = {
      title: 'Assigned Chore',
      description: 'Chore assigned to another member',
      household_id: household.id,
      assigned_to: assignee.id,
      created_by: creator.id,
      status: 'to_do',
      due_date: null,
      priority: 'medium'
    };

    const result = await createChore(choreInput);
    
    expect(result.assigned_to).toEqual(assignee.id);
    expect(result.created_by).toEqual(creator.id);
  });
});