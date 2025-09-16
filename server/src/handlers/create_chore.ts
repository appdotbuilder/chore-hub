import { db } from '../db';
import { choresTable, householdMembersTable } from '../db/schema';
import { type CreateChoreInput, type Chore } from '../schema';
import { eq, and, max } from 'drizzle-orm';

export const createChore = async (input: CreateChoreInput): Promise<Chore> => {
  try {
    // First, verify that the user creating the chore is a member of the household
    const memberCheck = await db.select()
      .from(householdMembersTable)
      .where(
        and(
          eq(householdMembersTable.household_id, input.household_id),
          eq(householdMembersTable.user_id, input.created_by)
        )
      )
      .execute();

    if (memberCheck.length === 0) {
      throw new Error('User is not a member of this household');
    }

    // If assigned_to is specified, verify that the assignee is also a member of the household
    if (input.assigned_to !== null && input.assigned_to !== undefined) {
      const assigneeCheck = await db.select()
        .from(householdMembersTable)
        .where(
          and(
            eq(householdMembersTable.household_id, input.household_id),
            eq(householdMembersTable.user_id, input.assigned_to)
          )
        )
        .execute();

      if (assigneeCheck.length === 0) {
        throw new Error('Assigned user is not a member of this household');
      }
    }

    // Calculate the next order_index by finding the max order_index in the household and adding 1
    const maxOrderResult = await db.select({
      maxOrder: max(choresTable.order_index)
    })
      .from(choresTable)
      .where(eq(choresTable.household_id, input.household_id))
      .execute();

    const nextOrderIndex = (maxOrderResult[0]?.maxOrder ?? -1) + 1;

    // Insert the new chore
    const result = await db.insert(choresTable)
      .values({
        title: input.title,
        description: input.description,
        household_id: input.household_id,
        assigned_to: input.assigned_to,
        created_by: input.created_by,
        status: input.status,
        due_date: input.due_date,
        priority: input.priority,
        order_index: nextOrderIndex
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Chore creation failed:', error);
    throw error;
  }
};