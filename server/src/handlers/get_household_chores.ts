import { db } from '../db';
import { choresTable } from '../db/schema';
import { type GetHouseholdChoresInput, type Chore } from '../schema';
import { eq, and, asc } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

export const getHouseholdChores = async (input: GetHouseholdChoresInput): Promise<Chore[]> => {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [];

    // Always filter by household_id
    conditions.push(eq(choresTable.household_id, input.household_id));

    // Optional status filter
    if (input.status) {
      conditions.push(eq(choresTable.status, input.status));
    }

    // Optional assigned_to filter
    if (input.assigned_to !== undefined) {
      conditions.push(eq(choresTable.assigned_to, input.assigned_to));
    }

    // Build and execute query
    const results = await db.select()
      .from(choresTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .orderBy(asc(choresTable.order_index))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get household chores:', error);
    throw error;
  }
};