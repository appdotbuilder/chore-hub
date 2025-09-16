import { type HouseholdMember } from '../schema';

export async function getHouseholdMembers(householdId: number): Promise<HouseholdMember[]> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching all members of a specific household.
    // Should validate that the requesting user is a member of the household.
    // Should include user information via relations for displaying member details.
    return Promise.resolve([]);
}