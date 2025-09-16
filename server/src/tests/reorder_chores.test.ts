import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, choresTable, householdMembersTable } from '../db/schema';
import { type ReorderChoresInput } from '../schema';
import { reorderChores } from '../handlers/reorder_chores';
import { eq } from 'drizzle-orm';

describe('reorderChores', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUser: any;
  let testHousehold: any;
  let testChores: any[];

  beforeEach(async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null
      })
      .returning()
      .execute();
    testUser = userResult[0];

    // Create test household
    const householdResult = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A test household',
        invite_code: 'TEST123',
        created_by: testUser.id
      })
      .returning()
      .execute();
    testHousehold = householdResult[0];

    // Add user as household member
    await db.insert(householdMembersTable)
      .values({
        household_id: testHousehold.id,
        user_id: testUser.id,
        role: 'admin'
      })
      .execute();

    // Create test chores with initial order
    const choreResults = await db.insert(choresTable)
      .values([
        {
          title: 'Chore 1',
          description: 'First chore',
          household_id: testHousehold.id,
          created_by: testUser.id,
          assigned_to: testUser.id,
          status: 'to_do',
          priority: 'medium',
          order_index: 1
        },
        {
          title: 'Chore 2', 
          description: 'Second chore',
          household_id: testHousehold.id,
          created_by: testUser.id,
          assigned_to: testUser.id,
          status: 'to_do',
          priority: 'medium',
          order_index: 2
        },
        {
          title: 'Chore 3',
          description: 'Third chore',
          household_id: testHousehold.id,
          created_by: testUser.id,
          assigned_to: testUser.id,
          status: 'to_do',
          priority: 'medium',
          order_index: 3
        }
      ])
      .returning()
      .execute();
    testChores = choreResults;
  });

  it('should successfully reorder chores', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: [
        { id: testChores[0].id, order_index: 3 }, // Move first chore to last
        { id: testChores[1].id, order_index: 1 }, // Move second chore to first
        { id: testChores[2].id, order_index: 2 }  // Move third chore to middle
      ]
    };

    const result = await reorderChores(input);
    expect(result).toBe(true);

    // Verify the order has been updated in database
    const updatedChores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.household_id, testHousehold.id))
      .execute();

    // Find each chore and verify its new order
    const chore1 = updatedChores.find(c => c.id === testChores[0].id);
    const chore2 = updatedChores.find(c => c.id === testChores[1].id);
    const chore3 = updatedChores.find(c => c.id === testChores[2].id);

    expect(chore1?.order_index).toBe(3);
    expect(chore2?.order_index).toBe(1);
    expect(chore3?.order_index).toBe(2);

    // Verify updated_at timestamps were updated
    expect(chore1?.updated_at).toBeInstanceOf(Date);
    expect(chore2?.updated_at).toBeInstanceOf(Date);
    expect(chore3?.updated_at).toBeInstanceOf(Date);
  });

  it('should handle empty chore orders array', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: []
    };

    const result = await reorderChores(input);
    expect(result).toBe(true);

    // Verify original order is unchanged
    const chores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.household_id, testHousehold.id))
      .execute();

    const sortedChores = chores.sort((a, b) => a.id - b.id);
    expect(sortedChores[0].order_index).toBe(1);
    expect(sortedChores[1].order_index).toBe(2);
    expect(sortedChores[2].order_index).toBe(3);
  });

  it('should handle partial reordering', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: [
        { id: testChores[0].id, order_index: 5 }, // Only reorder first chore
      ]
    };

    const result = await reorderChores(input);
    expect(result).toBe(true);

    // Verify only the specified chore was updated
    const updatedChores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.household_id, testHousehold.id))
      .execute();

    const chore1 = updatedChores.find(c => c.id === testChores[0].id);
    const chore2 = updatedChores.find(c => c.id === testChores[1].id);
    const chore3 = updatedChores.find(c => c.id === testChores[2].id);

    expect(chore1?.order_index).toBe(5);
    expect(chore2?.order_index).toBe(2); // Unchanged
    expect(chore3?.order_index).toBe(3); // Unchanged
  });

  it('should reject reordering chores that do not exist', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: [
        { id: 99999, order_index: 1 }, // Non-existent chore
        { id: testChores[0].id, order_index: 2 }
      ]
    };

    await expect(reorderChores(input)).rejects.toThrow(/do not exist or do not belong/i);
  });

  it('should reject reordering chores from different household', async () => {
    // Create another household
    const otherUserResult = await db.insert(usersTable)
      .values({
        email: 'other@example.com',
        name: 'Other User',
        avatar_url: null
      })
      .returning()
      .execute();
    
    const otherHouseholdResult = await db.insert(householdsTable)
      .values({
        name: 'Other Household',
        description: 'Another household',
        invite_code: 'OTHER123',
        created_by: otherUserResult[0].id
      })
      .returning()
      .execute();

    // Create chore in other household
    const otherChoreResult = await db.insert(choresTable)
      .values({
        title: 'Other Chore',
        description: 'Chore in other household',
        household_id: otherHouseholdResult[0].id,
        created_by: otherUserResult[0].id,
        status: 'to_do',
        priority: 'medium',
        order_index: 1
      })
      .returning()
      .execute();

    const input: ReorderChoresInput = {
      household_id: testHousehold.id, // Try to reorder in test household
      chore_orders: [
        { id: otherChoreResult[0].id, order_index: 1 }, // But chore belongs to other household
        { id: testChores[0].id, order_index: 2 }
      ]
    };

    await expect(reorderChores(input)).rejects.toThrow(/do not exist or do not belong/i);
  });

  it('should handle reordering with duplicate order indices', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: [
        { id: testChores[0].id, order_index: 1 },
        { id: testChores[1].id, order_index: 1 }, // Same order index
        { id: testChores[2].id, order_index: 1 }  // Same order index
      ]
    };

    const result = await reorderChores(input);
    expect(result).toBe(true);

    // Verify all chores have the specified order index
    const updatedChores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.household_id, testHousehold.id))
      .execute();

    updatedChores.forEach(chore => {
      expect(chore.order_index).toBe(1);
    });
  });

  it('should handle reordering single chore', async () => {
    const input: ReorderChoresInput = {
      household_id: testHousehold.id,
      chore_orders: [
        { id: testChores[1].id, order_index: 10 }
      ]
    };

    const result = await reorderChores(input);
    expect(result).toBe(true);

    // Verify only the specified chore was updated
    const chore = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, testChores[1].id))
      .execute();

    expect(chore[0].order_index).toBe(10);
  });
});