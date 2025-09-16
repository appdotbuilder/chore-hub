import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, householdsTable, householdMembersTable, choresTable, choreCommentsTable } from '../db/schema';
import { type GetChoreCommentsInput } from '../schema';
import { getChoreComments } from '../handlers/get_chore_comments';

describe('getChoreComments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return comments for a chore in chronological order', async () => {
    // Create test user
    const user = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    // Create test household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        invite_code: 'TEST123',
        created_by: user[0].id
      })
      .returning()
      .execute();

    // Add user as household member
    await db.insert(householdMembersTable)
      .values({
        household_id: household[0].id,
        user_id: user[0].id,
        role: 'admin'
      })
      .execute();

    // Create test chore
    const chore = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        household_id: household[0].id,
        created_by: user[0].id
      })
      .returning()
      .execute();

    // Create comments with different timestamps
    const firstComment = await db.insert(choreCommentsTable)
      .values({
        chore_id: chore[0].id,
        user_id: user[0].id,
        content: 'First comment'
      })
      .returning()
      .execute();

    // Wait a bit to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const secondComment = await db.insert(choreCommentsTable)
      .values({
        chore_id: chore[0].id,
        user_id: user[0].id,
        content: 'Second comment'
      })
      .returning()
      .execute();

    const input: GetChoreCommentsInput = {
      chore_id: chore[0].id
    };

    const result = await getChoreComments(input);

    expect(result).toHaveLength(2);
    
    // Verify comments are ordered by created_at (oldest first)
    expect(result[0].content).toEqual('First comment');
    expect(result[1].content).toEqual('Second comment');
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[1].created_at).toBeInstanceOf(Date);
    expect(result[0].created_at <= result[1].created_at).toBe(true);

    // Verify all expected fields are present
    expect(result[0].id).toBeDefined();
    expect(result[0].chore_id).toEqual(chore[0].id);
    expect(result[0].user_id).toEqual(user[0].id);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return empty array when chore has no comments', async () => {
    // Create test user
    const user = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    // Create test household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        invite_code: 'TEST123',
        created_by: user[0].id
      })
      .returning()
      .execute();

    // Create test chore without comments
    const chore = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        household_id: household[0].id,
        created_by: user[0].id
      })
      .returning()
      .execute();

    const input: GetChoreCommentsInput = {
      chore_id: chore[0].id
    };

    const result = await getChoreComments(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should throw error when chore does not exist', async () => {
    const input: GetChoreCommentsInput = {
      chore_id: 99999 // Non-existent chore ID
    };

    await expect(getChoreComments(input)).rejects.toThrow(/Chore with id 99999 not found/i);
  });

  it('should return multiple comments from different users', async () => {
    // Create test users
    const user1 = await db.insert(usersTable)
      .values({
        email: 'user1@example.com',
        name: 'User One'
      })
      .returning()
      .execute();

    const user2 = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        name: 'User Two'
      })
      .returning()
      .execute();

    // Create test household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        invite_code: 'TEST123',
        created_by: user1[0].id
      })
      .returning()
      .execute();

    // Add both users as household members
    await db.insert(householdMembersTable)
      .values([
        {
          household_id: household[0].id,
          user_id: user1[0].id,
          role: 'admin'
        },
        {
          household_id: household[0].id,
          user_id: user2[0].id,
          role: 'member'
        }
      ])
      .execute();

    // Create test chore
    const chore = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        household_id: household[0].id,
        created_by: user1[0].id
      })
      .returning()
      .execute();

    // Create comments from different users
    await db.insert(choreCommentsTable)
      .values([
        {
          chore_id: chore[0].id,
          user_id: user1[0].id,
          content: 'Comment from user 1'
        },
        {
          chore_id: chore[0].id,
          user_id: user2[0].id,
          content: 'Comment from user 2'
        }
      ])
      .execute();

    const input: GetChoreCommentsInput = {
      chore_id: chore[0].id
    };

    const result = await getChoreComments(input);

    expect(result).toHaveLength(2);
    
    // Verify both users' comments are present
    const userIds = result.map(comment => comment.user_id).sort();
    expect(userIds).toEqual([user1[0].id, user2[0].id].sort());
    
    const contents = result.map(comment => comment.content).sort();
    expect(contents).toEqual(['Comment from user 1', 'Comment from user 2'].sort());
  });

  it('should handle long comment content correctly', async () => {
    // Create test user
    const user = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        name: 'Test User'
      })
      .returning()
      .execute();

    // Create test household
    const household = await db.insert(householdsTable)
      .values({
        name: 'Test Household',
        invite_code: 'TEST123',
        created_by: user[0].id
      })
      .returning()
      .execute();

    // Create test chore
    const chore = await db.insert(choresTable)
      .values({
        title: 'Test Chore',
        household_id: household[0].id,
        created_by: user[0].id
      })
      .returning()
      .execute();

    const longContent = 'This is a very long comment that tests the ability to handle longer text content. '.repeat(5);

    // Create comment with long content
    await db.insert(choreCommentsTable)
      .values({
        chore_id: chore[0].id,
        user_id: user[0].id,
        content: longContent
      })
      .execute();

    const input: GetChoreCommentsInput = {
      chore_id: chore[0].id
    };

    const result = await getChoreComments(input);

    expect(result).toHaveLength(1);
    expect(result[0].content).toEqual(longContent);
    expect(result[0].content.length).toBeGreaterThan(100);
  });
});