import { db } from '../db';
import { householdMembersTable, usersTable } from '../db/schema';
import { type HouseholdMember } from '../schema';
import { eq } from 'drizzle-orm';

export const getHouseholdMembers = async (householdId: number): Promise<HouseholdMember[]> => {
  try {
    // Query household members with user information via join
    const results = await db.select()
      .from(householdMembersTable)
      .innerJoin(usersTable, eq(householdMembersTable.user_id, usersTable.id))
      .where(eq(householdMembersTable.household_id, householdId))
      .execute();

    // Map joined results to HouseholdMember format
    return results.map(result => ({
      id: result.household_members.id,
      household_id: result.household_members.household_id,
      user_id: result.household_members.user_id,
      role: result.household_members.role,
      joined_at: result.household_members.joined_at
    }));
  } catch (error) {
    console.error('Failed to fetch household members:', error);
    throw error;
  }
};