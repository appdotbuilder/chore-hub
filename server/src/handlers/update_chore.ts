import { db } from '../db';
import { choresTable } from '../db/schema';
import { type UpdateChoreInput, type Chore } from '../schema';
import { eq } from 'drizzle-orm';

export const updateChore = async (input: UpdateChoreInput): Promise<Chore> => {
  try {
    // Check if chore exists first
    const existingChore = await db.select()
      .from(choresTable)
      .where(eq(choresTable.id, input.id))
      .execute();

    if (existingChore.length === 0) {
      throw new Error(`Chore with id ${input.id} not found`);
    }

    // Prepare update values, only including defined fields
    const updateValues: any = {
      updated_at: new Date(),
    };

    if (input.title !== undefined) {
      updateValues.title = input.title;
    }
    
    if (input.description !== undefined) {
      updateValues.description = input.description;
    }
    
    if (input.assigned_to !== undefined) {
      updateValues.assigned_to = input.assigned_to;
    }
    
    if (input.status !== undefined) {
      updateValues.status = input.status;
    }
    
    if (input.due_date !== undefined) {
      updateValues.due_date = input.due_date;
    }
    
    if (input.priority !== undefined) {
      updateValues.priority = input.priority;
    }

    // Update the chore
    const result = await db.update(choresTable)
      .set(updateValues)
      .where(eq(choresTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Chore update failed:', error);
    throw error;
  }
};