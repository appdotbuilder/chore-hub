import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, choresTable, choreCommentsTable } from '../db/schema';
import { deleteChore } from '../handlers/delete_chore';
import { eq } from 'drizzle-orm';

describe('deleteChore', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing chore', async () => {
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
        description: null,
        invite_code: 'TEST123',
        created_by: userId
      })
      .returning()
      .execute();
    const householdId = householdResult[0].id;

    // Create test chore
    const choreResult = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        description: 'A chore to be deleted',
        household_id: householdId,
        assigned_to: null,
        created_by: userId,
        status: 'to_do',
        due_date: null,
        priority: 'medium',
        order_index: 0
      })
      .returning()
      .execute();
    const choreId = choreResult[0].id;

    // Delete the chore
    const result = await deleteChore(choreId);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify chore no longer exists in database
    const chores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, choreId))
      .execute();

    expect(chores).toHaveLength(0);
  });

  it('should return false for non-existent chore', async () => {
    const nonExistentId = 99999;
    
    const result = await deleteChore(nonExistentId);

    expect(result).toBe(false);
  });

  it('should cascade delete associated comments', async () => {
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
        description: null,
        invite_code: 'TEST123',
        created_by: userId
      })
      .returning()
      .execute();
    const householdId = householdResult[0].id;

    // Create test chore
    const choreResult = await db.insert(choresTable)
      .values({
        title: 'Test Chore with Comments',
        description: 'A chore with comments',
        household_id: householdId,
        assigned_to: null,
        created_by: userId,
        status: 'to_do',
        due_date: null,
        priority: 'medium',
        order_index: 0
      })
      .returning()
      .execute();
    const choreId = choreResult[0].id;

    // Create test comment
    await db.insert(choreCommentsTable)
      .values({
        chore_id: choreId,
        user_id: userId,
        content: 'Test comment'
      })
      .execute();

    // Verify comment exists before deletion
    const commentsBefore = await db.select()
      .from(choreCommentsTable)
      .where(eq(choreCommentsTable.chore_id, choreId))
      .execute();
    expect(commentsBefore).toHaveLength(1);

    // Delete the chore
    const result = await deleteChore(choreId);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify associated comments were also deleted due to cascade
    const commentsAfter = await db.select()
      .from(choreCommentsTable)
      .where(eq(choreCommentsTable.chore_id, choreId))
      .execute();
    expect(commentsAfter).toHaveLength(0);
  });

  it('should handle multiple deletion attempts gracefully', async () => {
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
        description: null,
        invite_code: 'TEST123',
        created_by: userId
      })
      .returning()
      .execute();
    const householdId = householdResult[0].id;

    // Create test chore
    const choreResult = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        description: 'A chore to be deleted twice',
        household_id: householdId,
        assigned_to: null,
        created_by: userId,
        status: 'to_do',
        due_date: null,
        priority: 'medium',
        order_index: 0
      })
      .returning()
      .execute();
    const choreId = choreResult[0].id;

    // First deletion should succeed
    const firstResult = await deleteChore(choreId);
    expect(firstResult).toBe(true);

    // Second deletion should return false (chore no longer exists)
    const secondResult = await deleteChore(choreId);
    expect(secondResult).toBe(false);
  });

  it('should delete chore with all possible field values', async () => {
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

    // Create assignee user
    const assigneeResult = await db.insert(usersTable)
      .values({
        email: 'assignee@example.com',
        name: 'Assignee User',
        avatar_url: null
      })
      .returning()
      .execute();
    const assigneeId = assigneeResult[0].id;

    // Create test household
    const householdResult = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: null,
        invite_code: 'TEST123',
        created_by: userId
      })
      .returning()
      .execute();
    const householdId = householdResult[0].id;

    // Create test chore with all fields populated
    const choreResult = await db.insert(choresTable)
      .values({
        title: 'Complex Test Chore',
        description: 'A complex chore with all fields',
        household_id: householdId,
        assigned_to: assigneeId,
        created_by: userId,
        status: 'in_progress',
        due_date: new Date('2024-12-31'),
        priority: 'high',
        order_index: 5
      })
      .returning()
      .execute();
    const choreId = choreResult[0].id;

    // Delete the chore
    const result = await deleteChore(choreId);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify chore no longer exists in database
    const chores = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, choreId))
      .execute();

    expect(chores).toHaveLength(0);
  });
});