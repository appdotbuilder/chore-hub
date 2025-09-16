import { type GetChoreCommentsInput, type ChoreComment } from '../schema';

export async function getChoreComments(input: GetChoreCommentsInput): Promise<ChoreComment[]> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching all comments for a specific chore.
    // Should validate that the user has access to the chore (member of the household).
    // Comments should be ordered by created_at timestamp.
    return Promise.resolve([]);
}