import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

const testInput: CreateUserInput = {
  email: 'test@example.com',
  name: 'Test User',
  avatar_url: 'https://example.com/avatar.jpg'
};

const testInputWithoutAvatar: CreateUserInput = {
  email: 'noavatar@example.com',
  name: 'No Avatar User',
  avatar_url: null
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user with all fields', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.email).toEqual('test@example.com');
    expect(result.name).toEqual('Test User');
    expect(result.avatar_url).toEqual('https://example.com/avatar.jpg');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a user without avatar_url', async () => {
    const result = await createUser(testInputWithoutAvatar);

    expect(result.email).toEqual('noavatar@example.com');
    expect(result.name).toEqual('No Avatar User');
    expect(result.avatar_url).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query the database to verify the user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].name).toEqual('Test User');
    expect(users[0].avatar_url).toEqual('https://example.com/avatar.jpg');
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for duplicate email', async () => {
    // Create first user
    await createUser(testInput);

    // Attempt to create second user with same email
    await expect(createUser(testInput)).rejects.toThrow(/already exists/i);
  });

  it('should allow different users with different emails', async () => {
    const firstUser = await createUser(testInput);
    
    const secondInput: CreateUserInput = {
      email: 'different@example.com',
      name: 'Different User',
      avatar_url: null
    };
    
    const secondUser = await createUser(secondInput);

    expect(firstUser.id).not.toEqual(secondUser.id);
    expect(firstUser.email).toEqual('test@example.com');
    expect(secondUser.email).toEqual('different@example.com');

    // Verify both users exist in database
    const allUsers = await db.select()
      .from(usersTable)
      .execute();

    expect(allUsers).toHaveLength(2);
  });

  it('should handle email case sensitivity correctly', async () => {
    await createUser(testInput);

    const uppercaseEmailInput: CreateUserInput = {
      email: 'TEST@EXAMPLE.COM',
      name: 'Uppercase Email User',
      avatar_url: null
    };

    // This should not throw since emails are case-sensitive in our implementation
    const result = await createUser(uppercaseEmailInput);
    expect(result.email).toEqual('TEST@EXAMPLE.COM');
  });

  it('should generate auto-incrementing IDs', async () => {
    const firstUser = await createUser(testInput);
    
    const secondInput: CreateUserInput = {
      email: 'second@example.com',
      name: 'Second User',
      avatar_url: null
    };
    
    const secondUser = await createUser(secondInput);

    expect(secondUser.id).toBeGreaterThan(firstUser.id);
    expect(secondUser.id - firstUser.id).toEqual(1);
  });
});