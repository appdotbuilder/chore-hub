import { db } from '../db';
import { choresTable, householdMembersTable } from '../db/schema';
import { type ReorderChoresInput } from '../schema';
import { eq, and, inArray } from 'drizzle-orm';

export async function reorderChores(input: ReorderChoresInput): Promise<boolean> {
  try {
    // Extract chore IDs for validation
    const choreIds = input.chore_orders.map(order => order.id);
    
    if (choreIds.length === 0) {
      return true; // Nothing to reorder
    }

    // Validate that all chores belong to the specified household
    const chores = await db.select()
      .from(choresTable)
      .where(and(
        inArray(choresTable.id, choreIds),
        eq(choresTable.household_id, input.household_id)
      ))
      .execute();

    // Check if all chores exist and belong to the household
    if (chores.length !== choreIds.length) {
      throw new Error('Some chores do not exist or do not belong to the specified household');
    }

    // Update all chores' order_index values in a single transaction
    await db.transaction(async (tx) => {
      for (const choreOrder of input.chore_orders) {
        await tx.update(choresTable)
          .set({ 
            order_index: choreOrder.order_index,
            updated_at: new Date()
          })
          .where(eq(choresTable.id, choreOrder.id))
          .execute();
      }
    });

    return true;
  } catch (error) {
    console.error('Chore reordering failed:', error);
    throw error;
  }
}