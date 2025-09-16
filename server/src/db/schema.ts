import { serial, text, pgTable, timestamp, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Define enums
export const roleEnum = pgEnum('role', ['admin', 'member']);
export const choreStatusEnum = pgEnum('chore_status', ['to_do', 'in_progress', 'done']);
export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  avatar_url: text('avatar_url'), // Nullable by default
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Households table
export const householdsTable = pgTable('households', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'), // Nullable by default
  invite_code: text('invite_code').notNull().unique(),
  created_by: integer('created_by').notNull().references(() => usersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Household members table (many-to-many relationship between users and households)
export const householdMembersTable = pgTable('household_members', {
  id: serial('id').primaryKey(),
  household_id: integer('household_id').notNull().references(() => householdsTable.id, { onDelete: 'cascade' }),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  role: roleEnum('role').notNull().default('member'),
  joined_at: timestamp('joined_at').defaultNow().notNull(),
});

// Chores table
export const choresTable = pgTable('chores', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'), // Nullable by default
  household_id: integer('household_id').notNull().references(() => householdsTable.id, { onDelete: 'cascade' }),
  assigned_to: integer('assigned_to').references(() => usersTable.id), // Nullable - chore may be unassigned
  created_by: integer('created_by').notNull().references(() => usersTable.id),
  status: choreStatusEnum('status').notNull().default('to_do'),
  due_date: timestamp('due_date'), // Nullable by default
  priority: priorityEnum('priority').notNull().default('medium'),
  order_index: integer('order_index').notNull().default(0),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Chore comments table
export const choreCommentsTable = pgTable('chore_comments', {
  id: serial('id').primaryKey(),
  chore_id: integer('chore_id').notNull().references(() => choresTable.id, { onDelete: 'cascade' }),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations for better query building
export const usersRelations = relations(usersTable, ({ many }) => ({
  createdHouseholds: many(householdsTable),
  householdMemberships: many(householdMembersTable),
  createdChores: many(choresTable, { relationName: 'creator' }),
  assignedChores: many(choresTable, { relationName: 'assignee' }),
  choreComments: many(choreCommentsTable),
}));

export const householdsRelations = relations(householdsTable, ({ one, many }) => ({
  creator: one(usersTable, {
    fields: [householdsTable.created_by],
    references: [usersTable.id],
  }),
  members: many(householdMembersTable),
  chores: many(choresTable),
}));

export const householdMembersRelations = relations(householdMembersTable, ({ one }) => ({
  household: one(householdsTable, {
    fields: [householdMembersTable.household_id],
    references: [householdsTable.id],
  }),
  user: one(usersTable, {
    fields: [householdMembersTable.user_id],
    references: [usersTable.id],
  }),
}));

export const choresRelations = relations(choresTable, ({ one, many }) => ({
  household: one(householdsTable, {
    fields: [choresTable.household_id],
    references: [householdsTable.id],
  }),
  assignee: one(usersTable, {
    fields: [choresTable.assigned_to],
    references: [usersTable.id],
    relationName: 'assignee',
  }),
  creator: one(usersTable, {
    fields: [choresTable.created_by],
    references: [usersTable.id],
    relationName: 'creator',
  }),
  comments: many(choreCommentsTable),
}));

export const choreCommentsRelations = relations(choreCommentsTable, ({ one }) => ({
  chore: one(choresTable, {
    fields: [choreCommentsTable.chore_id],
    references: [choresTable.id],
  }),
  user: one(usersTable, {
    fields: [choreCommentsTable.user_id],
    references: [usersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Household = typeof householdsTable.$inferSelect;
export type NewHousehold = typeof householdsTable.$inferInsert;

export type HouseholdMember = typeof householdMembersTable.$inferSelect;
export type NewHouseholdMember = typeof householdMembersTable.$inferInsert;

export type Chore = typeof choresTable.$inferSelect;
export type NewChore = typeof choresTable.$inferInsert;

export type ChoreComment = typeof choreCommentsTable.$inferSelect;
export type NewChoreComment = typeof choreCommentsTable.$inferInsert;

// Export all tables for relation queries
export const tables = {
  users: usersTable,
  households: householdsTable,
  householdMembers: householdMembersTable,
  chores: choresTable,
  choreComments: choreCommentsTable,
};