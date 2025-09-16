import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable, choresTable, choreCommentsTable } from '../db/schema';
import { type CreateCommentInput } from '../schema';
import { createComment } from '../handlers/create_comment';
import { eq, and } from 'drizzle-orm';

describe('createComment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  async function createTestData() {
    // Create users
    const users = await db.insert(usersTable)
      .values([
        { email: 'creator@example.com', name: 'Creator User' },
        { email: 'member@example.com', name: 'Member User' },
        { email: 'nonmember@example.com', name: 'Non-member User' }
      ])
      .returning()
      .execute();

    // Create household
    const households = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        description: 'A test household',
        invite_code: 'TEST123',
        created_by: users[0].id
      })
      .returning()
      .execute();

    // Add users as members
    await db.insert(householdMembersTable)
      .values([
        {
          household_id: households[0].id,
          user_id: users[0].id,
          role: 'admin'
        },
        {
          household_id: households[0].id,
          user_id: users[1].id,
          role: 'member'
        }
      ])
      .execute();

    // Create a chore
    const chores = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        description: 'A test chore',
        household_id: households[0].id,
        assigned_to: users[1].id,
        created_by: users[0].id,
        status: 'to_do',
        priority: 'medium',
        order_index: 1
      })
      .returning()
      .execute();

    return {
      users,
      households,
      chores
    };
  }

  it('should create a comment for a chore by a household member', async () => {
    const { users, chores } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[1].id,
      content: 'This is a test comment'
    };

    const result = await createComment(input);

    // Validate the returned comment
    expect(result.chore_id).toEqual(chores[0].id);
    expect(result.user_id).toEqual(users[1].id);
    expect(result.content).toEqual('This is a test comment');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save comment to database', async () => {
    const { users, chores } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[0].id,
      content: 'Comment saved to database'
    };

    const result = await createComment(input);

    // Query the database to verify the comment was saved
    const comments = await db.select()
      .from(choreCommentsTable)
      .where(eq(choreCommentsTable.id, result.id))
      .execute();

    expect(comments).toHaveLength(1);
    expect(comments[0].chore_id).toEqual(chores[0].id);
    expect(comments[0].user_id).toEqual(users[0].id);
    expect(comments[0].content).toEqual('Comment saved to database');
    expect(comments[0].created_at).toBeInstanceOf(Date);
    expect(comments[0].updated_at).toBeInstanceOf(Date);
  });

  it('should allow admin to comment on chore', async () => {
    const { users, chores } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[0].id, // Admin user
      content: 'Admin comment'
    };

    const result = await createComment(input);

    expect(result.user_id).toEqual(users[0].id);
    expect(result.content).toEqual('Admin comment');
  });

  it('should allow regular member to comment on chore', async () => {
    const { users, chores } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[1].id, // Regular member
      content: 'Member comment'
    };

    const result = await createComment(input);

    expect(result.user_id).toEqual(users[1].id);
    expect(result.content).toEqual('Member comment');
  });

  it('should throw error when chore does not exist', async () => {
    const { users } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: 9999, // Non-existent chore ID
      user_id: users[0].id,
      content: 'Comment on non-existent chore'
    };

    await expect(createComment(input)).rejects.toThrow(/chore not found/i);
  });

  it('should throw error when user is not a household member', async () => {
    const { users, chores } = await createTestData();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[2].id, // Non-member user
      content: 'Unauthorized comment'
    };

    await expect(createComment(input)).rejects.toThrow(/not a member of the household/i);
  });

  it('should create multiple comments on the same chore', async () => {
    const { users, chores } = await createTestData();

    const input1: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[0].id,
      content: 'First comment'
    };

    const input2: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[1].id,
      content: 'Second comment'
    };

    const result1 = await createComment(input1);
    const result2 = await createComment(input2);

    // Verify both comments were created
    expect(result1.content).toEqual('First comment');
    expect(result2.content).toEqual('Second comment');
    expect(result1.id).not.toEqual(result2.id);

    // Verify both comments exist in database
    const comments = await db.select()
      .from(choreCommentsTable)
      .where(eq(choreCommentsTable.chore_id, chores[0].id))
      .execute();

    expect(comments).toHaveLength(2);
  });

  it('should create comment with proper timestamps', async () => {
    const { users, chores } = await createTestData();
    const beforeCreate = new Date();

    const input: CreateCommentInput = {
      chore_id: chores[0].id,
      user_id: users[0].id,
      content: 'Timestamp test comment'
    };

    const result = await createComment(input);
    const afterCreate = new Date();

    // Verify timestamps are within expected range
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreate.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreate.getTime());
  });
});