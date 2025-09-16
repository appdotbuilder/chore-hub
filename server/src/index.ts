import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import all schemas
import {
  createUserInputSchema,
  createHouseholdInputSchema,
  joinHouseholdInputSchema,
  getUserHouseholdsInputSchema,
  updateHouseholdInputSchema,
  createChoreInputSchema,
  updateChoreInputSchema,
  getHouseholdChoresInputSchema,
  reorderChoresInputSchema,
  createCommentInputSchema,
  getChoreCommentsInputSchema,
} from './schema';

// Import all handlers
import { createUser } from './handlers/create_user';
import { getUser } from './handlers/get_user';
import { createHousehold } from './handlers/create_household';
import { joinHousehold } from './handlers/join_household';
import { getUserHouseholds } from './handlers/get_user_households';
import { updateHousehold } from './handlers/update_household';
import { createChore } from './handlers/create_chore';
import { updateChore } from './handlers/update_chore';
import { deleteChore } from './handlers/delete_chore';
import { getHouseholdChores } from './handlers/get_household_chores';
import { reorderChores } from './handlers/reorder_chores';
import { createComment } from './handlers/create_comment';
import { getChoreComments } from './handlers/get_chore_comments';
import { getHouseholdMembers } from './handlers/get_household_members';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),

  getUser: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUser(input.userId)),

  // Household management
  createHousehold: publicProcedure
    .input(createHouseholdInputSchema)
    .mutation(({ input }) => createHousehold(input)),

  joinHousehold: publicProcedure
    .input(joinHouseholdInputSchema)
    .mutation(({ input }) => joinHousehold(input)),

  getUserHouseholds: publicProcedure
    .input(getUserHouseholdsInputSchema)
    .query(({ input }) => getUserHouseholds(input)),

  updateHousehold: publicProcedure
    .input(updateHouseholdInputSchema)
    .mutation(({ input }) => updateHousehold(input)),

  getHouseholdMembers: publicProcedure
    .input(z.object({ householdId: z.number() }))
    .query(({ input }) => getHouseholdMembers(input.householdId)),

  // Chore management
  createChore: publicProcedure
    .input(createChoreInputSchema)
    .mutation(({ input }) => createChore(input)),

  updateChore: publicProcedure
    .input(updateChoreInputSchema)
    .mutation(({ input }) => updateChore(input)),

  deleteChore: publicProcedure
    .input(z.object({ choreId: z.number() }))
    .mutation(({ input }) => deleteChore(input.choreId)),

  getHouseholdChores: publicProcedure
    .input(getHouseholdChoresInputSchema)
    .query(({ input }) => getHouseholdChores(input)),

  reorderChores: publicProcedure
    .input(reorderChoresInputSchema)
    .mutation(({ input }) => reorderChores(input)),

  // Comment management
  createComment: publicProcedure
    .input(createCommentInputSchema)
    .mutation(({ input }) => createComment(input)),

  getChoreComments: publicProcedure
    .input(getChoreCommentsInputSchema)
    .query(({ input }) => getChoreComments(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();