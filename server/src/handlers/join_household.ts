import { db } from '../db';
import { householdsTable, householdMembersTable } from '../db/schema';
import { type JoinHouseholdInput, type HouseholdMember } from '../schema';
import { eq, and } from 'drizzle-orm';

export const joinHousehold = async (input: JoinHouseholdInput): Promise<HouseholdMember> => {
  try {
    // First, find the household by invite code
    const households = await db.select()
      .from(householdsTable)
      .where(eq(householdsTable.invite_code, input.invite_code))
      .execute();

    if (households.length === 0) {
      throw new Error('Invalid invite code');
    }

    const household = households[0];

    // Check if the user is already a member of this household
    const existingMembers = await db.select()
      .from(householdMembersTable)
      .where(and(
        eq(householdMembersTable.household_id, household.id),
        eq(householdMembersTable.user_id, input.user_id)
      ))
      .execute();

    if (existingMembers.length > 0) {
      throw new Error('User is already a member of this household');
    }

    // Add the user as a member
    const result = await db.insert(householdMembersTable)
      .values({
        household_id: household.id,
        user_id: input.user_id,
        role: 'member'
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to join household:', error);
    throw error;
  }
};