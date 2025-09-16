import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { getUser } from '../handlers/get_user';

// Test user data
const testUserData: CreateUserInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  avatar_url: 'https://example.com/avatar.jpg',
};

const testUserDataNoAvatar: CreateUserInput = {
  name: 'Jane Smith',
  email: 'jane.smith@example.com',
  avatar_url: null,
};

describe('getUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user when found', async () => {
    // Create a test user
    const createdUsers = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    const createdUser = createdUsers[0];

    // Fetch the user
    const result = await getUser(createdUser.id);

    // Verify user data
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdUser.id);
    expect(result!.name).toEqual('John Doe');
    expect(result!.email).toEqual('john.doe@example.com');
    expect(result!.avatar_url).toEqual('https://example.com/avatar.jpg');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return user with null avatar_url', async () => {
    // Create a test user without avatar
    const createdUsers = await db.insert(usersTable)
      .values(testUserDataNoAvatar)
      .returning()
      .execute();

    const createdUser = createdUsers[0];

    // Fetch the user
    const result = await getUser(createdUser.id);

    // Verify user data
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdUser.id);
    expect(result!.name).toEqual('Jane Smith');
    expect(result!.email).toEqual('jane.smith@example.com');
    expect(result!.avatar_url).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when user does not exist', async () => {
    // Try to fetch a non-existent user
    const result = await getUser(999999);

    expect(result).toBeNull();
  });

  it('should return correct user when multiple users exist', async () => {
    // Create multiple test users
    const user1Data = { ...testUserData, email: 'user1@example.com' };
    const user2Data = { ...testUserDataNoAvatar, email: 'user2@example.com' };

    const createdUser1 = await db.insert(usersTable)
      .values(user1Data)
      .returning()
      .execute();

    const createdUser2 = await db.insert(usersTable)
      .values(user2Data)
      .returning()
      .execute();

    // Fetch the second user
    const result = await getUser(createdUser2[0].id);

    // Verify correct user is returned
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdUser2[0].id);
    expect(result!.email).toEqual('user2@example.com');
    expect(result!.name).toEqual('Jane Smith');
    expect(result!.avatar_url).toBeNull();
    
    // Make sure it's not the first user
    expect(result!.id).not.toEqual(createdUser1[0].id);
    expect(result!.email).not.toEqual('user1@example.com');
  });

  it('should handle negative user ID', async () => {
    const result = await getUser(-1);
    expect(result).toBeNull();
  });

  it('should handle zero user ID', async () => {
    const result = await getUser(0);
    expect(result).toBeNull();
  });
});