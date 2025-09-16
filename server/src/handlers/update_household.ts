import { db } from '../db';
import { householdsTable } from '../db/schema';
import { type UpdateHouseholdInput, type Household } from '../schema';
import { eq } from 'drizzle-orm';

export const updateHousehold = async (input: UpdateHouseholdInput): Promise<Household> => {
  try {
    // Build the update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }

    if (input.description !== undefined) {
      updateData.description = input.description;
    }

    // Update household record
    const result = await db.update(householdsTable)
      .set(updateData)
      .where(eq(householdsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Household with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Household update failed:', error);
    throw error;
  }
};