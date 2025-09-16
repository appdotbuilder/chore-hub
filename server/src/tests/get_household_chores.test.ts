import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, choresTable } from '../db/schema';
import { type GetHouseholdChoresInput } from '../schema';
import { getHouseholdChores } from '../handlers/get_household_chores';

describe('getHouseholdChores', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUser1: any;
  let testUser2: any;
  let testHousehold: any;
  let testChore1: any;
  let testChore2: any;
  let testChore3: any;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          avatar_url: null,
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          avatar_url: null,
        }
      ])
      .returning()
      .execute();

    testUser1 = users[0];
    testUser2 = users[1];

    // Create test household
    const households = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A household for testing',
        invite_code: 'TEST123',
        created_by: testUser1.id,
      })
      .returning()
      .execute();

    testHousehold = households[0];

    // Create test chores with different statuses and assignments
    const chores = await db.insert(choresTable)
      .values([
        {
          title: 'Clean Kitchen',
          description: 'Clean all surfaces',
          household_id: testHousehold.id,
          assigned_to: testUser1.id,
          created_by: testUser1.id,
          status: 'to_do',
          priority: 'high',
          order_index: 1,
        },
        {
          title: 'Take Out Trash',
          description: 'Empty all trash cans',
          household_id: testHousehold.id,
          assigned_to: testUser2.id,
          created_by: testUser1.id,
          status: 'in_progress',
          priority: 'medium',
          order_index: 2,
        },
        {
          title: 'Vacuum Living Room',
          description: 'Vacuum carpets thoroughly',
          household_id: testHousehold.id,
          assigned_to: null,
          created_by: testUser2.id,
          status: 'done',
          priority: 'low',
          order_index: 3,
        }
      ])
      .returning()
      .execute();

    testChore1 = chores[0];
    testChore2 = chores[1];
    testChore3 = chores[2];
  });

  it('should get all chores for a household', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(3);
    
    // Verify chores are returned in order_index order
    expect(result[0].title).toEqual('Clean Kitchen');
    expect(result[1].title).toEqual('Take Out Trash');
    expect(result[2].title).toEqual('Vacuum Living Room');

    // Verify all chore fields are properly returned
    expect(result[0].id).toBeDefined();
    expect(result[0].household_id).toEqual(testHousehold.id);
    expect(result[0].assigned_to).toEqual(testUser1.id);
    expect(result[0].created_by).toEqual(testUser1.id);
    expect(result[0].status).toEqual('to_do');
    expect(result[0].priority).toEqual('high');
    expect(result[0].order_index).toEqual(1);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should filter chores by status', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'to_do',
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Clean Kitchen');
    expect(result[0].status).toEqual('to_do');
  });

  it('should filter chores by assigned user', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      assigned_to: testUser2.id,
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Take Out Trash');
    expect(result[0].assigned_to).toEqual(testUser2.id);
  });

  it('should filter chores by both status and assigned user', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'in_progress',
      assigned_to: testUser2.id,
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Take Out Trash');
    expect(result[0].status).toEqual('in_progress');
    expect(result[0].assigned_to).toEqual(testUser2.id);
  });

  it('should return empty array when no chores match filters', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'done',
      assigned_to: testUser1.id, // No done chores assigned to user1
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for non-existent household', async () => {
    const input: GetHouseholdChoresInput = {
      household_id: 99999,
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(0);
  });

  it('should handle unassigned chores correctly', async () => {
    // First, let's create a chore that's explicitly unassigned
    await db.insert(choresTable)
      .values({
        title: 'Unassigned Task',
        household_id: testHousehold.id,
        created_by: testUser1.id,
        assigned_to: null,
        order_index: 4,
      })
      .execute();

    // Get all chores and verify the unassigned ones are included
    const allChoresInput: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
    };

    const allResult = await getHouseholdChores(allChoresInput);
    const unassignedChores = allResult.filter(chore => chore.assigned_to === null);

    expect(allResult).toHaveLength(4); // 3 original + 1 new unassigned
    expect(unassignedChores).toHaveLength(2);
    expect(unassignedChores.some(chore => chore.title === 'Vacuum Living Room')).toBe(true);
    expect(unassignedChores.some(chore => chore.title === 'Unassigned Task')).toBe(true);
    
    // Verify that unassigned chores have null assigned_to
    unassignedChores.forEach(chore => {
      expect(chore.assigned_to).toBeNull();
    });
  });

  it('should maintain proper order_index sorting', async () => {
    // Create additional chores with different order indices
    await db.insert(choresTable)
      .values([
        {
          title: 'First Priority',
          household_id: testHousehold.id,
          created_by: testUser1.id,
          order_index: 0,
        },
        {
          title: 'Last Priority',
          household_id: testHousehold.id,
          created_by: testUser1.id,
          order_index: 10,
        }
      ])
      .execute();

    const input: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
    };

    const result = await getHouseholdChores(input);

    expect(result).toHaveLength(5);
    
    // Verify order by order_index
    expect(result[0].title).toEqual('First Priority');
    expect(result[0].order_index).toEqual(0);
    expect(result[1].title).toEqual('Clean Kitchen');
    expect(result[1].order_index).toEqual(1);
    expect(result[4].title).toEqual('Last Priority');
    expect(result[4].order_index).toEqual(10);
  });

  it('should handle multiple status filters correctly', async () => {
    const inputToDo: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'to_do',
    };

    const inputInProgress: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'in_progress',
    };

    const inputDone: GetHouseholdChoresInput = {
      household_id: testHousehold.id,
      status: 'done',
    };

    const todoResult = await getHouseholdChores(inputToDo);
    const inProgressResult = await getHouseholdChores(inputInProgress);
    const doneResult = await getHouseholdChores(inputDone);

    expect(todoResult).toHaveLength(1);
    expect(todoResult[0].status).toEqual('to_do');

    expect(inProgressResult).toHaveLength(1);
    expect(inProgressResult[0].status).toEqual('in_progress');

    expect(doneResult).toHaveLength(1);
    expect(doneResult[0].status).toEqual('done');
  });
});