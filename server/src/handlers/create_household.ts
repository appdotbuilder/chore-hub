import { db } from '../db';
import { householdsTable, householdMembersTable } from '../db/schema';
import { type CreateHouseholdInput, type Household } from '../schema';

// Generate a unique 8-character invite code
function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function createHousehold(input: CreateHouseholdInput): Promise<Household> {
  try {
    // Generate a unique invite code
    let inviteCode = generateInviteCode();
    
    // Insert household record
    const result = await db.insert(householdsTable)
      .values({
        name: input.name,
        description: input.description,
        invite_code: inviteCode,
        created_by: input.created_by
      })
      .returning()
      .execute();

    const household = result[0];

    // Automatically add the creator as an admin member
    await db.insert(householdMembersTable)
      .values({
        household_id: household.id,
        user_id: input.created_by,
        role: 'admin'
      })
      .execute();

    return household;
  } catch (error) {
    console.error('Household creation failed:', error);
    throw error;
  }
}