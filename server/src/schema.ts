import { z } from 'zod';

// User schema
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string(),
  avatar_url: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type User = z.infer<typeof userSchema>;

// Household workspace schema
export const householdSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  invite_code: z.string(),
  created_by: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Household = z.infer<typeof householdSchema>;

// Household member schema
export const householdMemberSchema = z.object({
  id: z.number(),
  household_id: z.number(),
  user_id: z.number(),
  role: z.enum(['admin', 'member']),
  joined_at: z.coerce.date(),
});

export type HouseholdMember = z.infer<typeof householdMemberSchema>;

// Chore status enum
export const choreStatusEnum = z.enum(['to_do', 'in_progress', 'done']);

// Chore schema
export const choreSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  household_id: z.number(),
  assigned_to: z.number().nullable(),
  created_by: z.number(),
  status: choreStatusEnum,
  due_date: z.coerce.date().nullable(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  order_index: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Chore = z.infer<typeof choreSchema>;

// Chore comment schema
export const choreCommentSchema = z.object({
  id: z.number(),
  chore_id: z.number(),
  user_id: z.number(),
  content: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type ChoreComment = z.infer<typeof choreCommentSchema>;

// Input schemas for creating entities

// Create user input
export const createUserInputSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  avatar_url: z.string().url().nullable(),
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Create household input
export const createHouseholdInputSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullable(),
  created_by: z.number(),
});

export type CreateHouseholdInput = z.infer<typeof createHouseholdInputSchema>;

// Join household input
export const joinHouseholdInputSchema = z.object({
  invite_code: z.string().min(6).max(10),
  user_id: z.number(),
});

export type JoinHouseholdInput = z.infer<typeof joinHouseholdInputSchema>;

// Create chore input
export const createChoreInputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).nullable(),
  household_id: z.number(),
  assigned_to: z.number().nullable(),
  created_by: z.number(),
  status: choreStatusEnum.default('to_do'),
  due_date: z.coerce.date().nullable(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type CreateChoreInput = z.infer<typeof createChoreInputSchema>;

// Update chore input
export const updateChoreInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).nullable().optional(),
  assigned_to: z.number().nullable().optional(),
  status: choreStatusEnum.optional(),
  due_date: z.coerce.date().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

export type UpdateChoreInput = z.infer<typeof updateChoreInputSchema>;

// Reorder chores input (for drag-and-drop)
export const reorderChoresInputSchema = z.object({
  household_id: z.number(),
  chore_orders: z.array(z.object({
    id: z.number(),
    order_index: z.number().int(),
  })),
});

export type ReorderChoresInput = z.infer<typeof reorderChoresInputSchema>;

// Create comment input
export const createCommentInputSchema = z.object({
  chore_id: z.number(),
  user_id: z.number(),
  content: z.string().min(1).max(500),
});

export type CreateCommentInput = z.infer<typeof createCommentInputSchema>;

// Update household input
export const updateHouseholdInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
});

export type UpdateHouseholdInput = z.infer<typeof updateHouseholdInputSchema>;

// Get household chores input
export const getHouseholdChoresInputSchema = z.object({
  household_id: z.number(),
  status: choreStatusEnum.optional(),
  assigned_to: z.number().optional(),
});

export type GetHouseholdChoresInput = z.infer<typeof getHouseholdChoresInputSchema>;

// Get user households input
export const getUserHouseholdsInputSchema = z.object({
  user_id: z.number(),
});

export type GetUserHouseholdsInput = z.infer<typeof getUserHouseholdsInputSchema>;

// Get chore comments input
export const getChoreCommentsInputSchema = z.object({
  chore_id: z.number(),
});

export type GetChoreCommentsInput = z.infer<typeof getChoreCommentsInputSchema>;