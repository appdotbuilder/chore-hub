import { db } from '../db';
import { choreCommentsTable, choresTable, usersTable } from '../db/schema';
import { type GetChoreCommentsInput, type ChoreComment } from '../schema';
import { eq, asc } from 'drizzle-orm';

export async function getChoreComments(input: GetChoreCommentsInput): Promise<ChoreComment[]> {
  try {
    // First verify that the chore exists
    const chore = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, input.chore_id))
      .execute();

    if (chore.length === 0) {
      throw new Error(`Chore with id ${input.chore_id} not found`);
    }

    // Get all comments for the chore, ordered by created_at
    const comments = await db.select()
      .from(choreCommentsTable)
      .where(eq(choreCommentsTable.chore_id, input.chore_id))
      .orderBy(asc(choreCommentsTable.created_at))
      .execute();

    return comments;
  } catch (error) {
    console.error('Failed to get chore comments:', error);
    throw error;
  }
}