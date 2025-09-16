import { db } from '../db';
import { choreCommentsTable, choresTable, householdMembersTable } from '../db/schema';
import { type CreateCommentInput, type ChoreComment } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createComment(input: CreateCommentInput): Promise<ChoreComment> {
  try {
    // First, validate that the chore exists and get its household_id
    const chore = await db.select({
      id: choresTable.id,
      household_id: choresTable.household_id
    })
      .from(choresTable)
      .where(eq(choresTable.id, input.chore_id))
      .execute();

    if (chore.length === 0) {
      throw new Error('Chore not found');
    }

    // Validate that the user is a member of the household that contains the chore
    const membership = await db.select()
      .from(householdMembersTable)
      .where(
        and(
          eq(householdMembersTable.household_id, chore[0].household_id),
          eq(householdMembersTable.user_id, input.user_id)
        )
      )
      .execute();

    if (membership.length === 0) {
      throw new Error('User is not a member of the household containing this chore');
    }

    // Insert the comment
    const result = await db.insert(choreCommentsTable)
      .values({
        chore_id: input.chore_id,
        user_id: input.user_id,
        content: input.content
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Comment creation failed:', error);
    throw error;
  }
}