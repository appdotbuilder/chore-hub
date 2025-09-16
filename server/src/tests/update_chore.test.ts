import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, choresTable } from '../db/schema';
import { type UpdateChoreInput } from '../schema';
import { updateChore } from '../handlers/update_chore';
import { eq } from 'drizzle-orm';

describe('updateChore', () => {
  let userId: number;
  let householdId: number;
  let choreId: number;

  beforeEach(async () => {
    await createDB();

    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        avatar_url: null,
      })
      .returning()
      .execute();
    userId = userResult[0].id;

    // Create test household
    const householdResult = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A household for testing',
        invite_code: 'TEST123',
        created_by: userId,
      })
      .returning()
      .execute();
    householdId = householdResult[0].id;

    // Create test chore
    const choreResult = await db.insert(choresTable)
      .values({
        title: 'Original Title',
        description: 'Original description',
        household_id: householdId,
        assigned_to: userId,
        created_by: userId,
        status: 'to_do',
        due_date: new Date('2024-01-15'),
        priority: 'medium',
        order_index: 0,
      })
      .returning()
      .execute();
    choreId = choreResult[0].id;
  });

  afterEach(resetDB);

  it('should update chore title', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      title: 'Updated Title',
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.title).toBe('Updated Title');
    expect(result.description).toBe('Original description'); // Should remain unchanged
    expect(result.status).toBe('to_do'); // Should remain unchanged
  });

  it('should update chore status', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      status: 'in_progress',
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.status).toBe('in_progress');
    expect(result.title).toBe('Original Title'); // Should remain unchanged
  });

  it('should update multiple fields at once', async () => {
    const newDueDate = new Date('2024-02-20');
    const input: UpdateChoreInput = {
      id: choreId,
      title: 'New Title',
      description: 'New description',
      status: 'done',
      priority: 'high',
      due_date: newDueDate,
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.title).toBe('New Title');
    expect(result.description).toBe('New description');
    expect(result.status).toBe('done');
    expect(result.priority).toBe('high');
    expect(result.due_date).toEqual(newDueDate);
    expect(result.assigned_to).toBe(userId); // Should remain unchanged
  });

  it('should update assigned_to to null (unassign chore)', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      assigned_to: null,
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.assigned_to).toBeNull();
  });

  it('should update description to null', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      description: null,
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.description).toBeNull();
  });

  it('should update due_date to null', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      due_date: null,
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.due_date).toBeNull();
  });

  it('should update updated_at timestamp', async () => {
    const beforeUpdate = new Date();
    
    const input: UpdateChoreInput = {
      id: choreId,
      title: 'Updated Title',
    };

    const result = await updateChore(input);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
  });

  it('should save changes to database', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
      title: 'Database Updated Title',
      status: 'done',
    };

    await updateChore(input);

    // Verify changes persisted in database
    const choreFromDb = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, choreId))
      .execute();

    expect(choreFromDb).toHaveLength(1);
    expect(choreFromDb[0].title).toBe('Database Updated Title');
    expect(choreFromDb[0].status).toBe('done');
  });

  it('should throw error for non-existent chore', async () => {
    const input: UpdateChoreInput = {
      id: 99999, // Non-existent ID
      title: 'Updated Title',
    };

    await expect(updateChore(input)).rejects.toThrow(/not found/i);
  });

  it('should handle empty update gracefully', async () => {
    const input: UpdateChoreInput = {
      id: choreId,
    };

    const result = await updateChore(input);

    // Should still update the updated_at timestamp
    expect(result.id).toBe(choreId);
    expect(result.title).toBe('Original Title'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should reassign chore to different user', async () => {
    // Create another user
    const anotherUserResult = await db.insert(usersTable)
      .values({
        email: 'another@example.com',
        name: 'Another User',
        avatar_url: null,
      })
      .returning()
      .execute();
    const anotherUserId = anotherUserResult[0].id;

    const input: UpdateChoreInput = {
      id: choreId,
      assigned_to: anotherUserId,
    };

    const result = await updateChore(input);

    expect(result.id).toBe(choreId);
    expect(result.assigned_to).toBe(anotherUserId);
  });
});