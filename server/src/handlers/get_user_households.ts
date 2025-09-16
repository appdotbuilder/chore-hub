import { db } from '../db';
import { householdsTable, householdMembersTable } from '../db/schema';
import { type GetUserHouseholdsInput, type Household } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUserHouseholds(input: GetUserHouseholdsInput): Promise<Household[]> {
  try {
    // Join household_members with households to get full household data for user
    const results = await db.select()
      .from(householdMembersTable)
      .innerJoin(householdsTable, eq(householdMembersTable.household_id, householdsTable.id))
      .where(eq(householdMembersTable.user_id, input.user_id))
      .execute();

    // Extract household data from joined results
    return results.map(result => result.households);
  } catch (error) {
    console.error('Get user households failed:', error);
    throw error;
  }
}