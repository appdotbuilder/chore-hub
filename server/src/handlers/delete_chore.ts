import { db } from '../db';
import { choresTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function deleteChore(choreId: number): Promise<boolean> {
  try {
    // Attempt to delete the chore
    const result = await db.delete(choresTable)
      .where(eq(choresTable.id, choreId))
      .execute();

    // Check if any rows were affected (chore existed and was deleted)
    return result.rowCount !== null && result.rowCount > 0;
  } catch (error) {
    console.error('Chore deletion failed:', error);
    throw error;
  }
}