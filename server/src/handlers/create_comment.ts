import { type CreateCommentInput, type ChoreComment } from '../schema';

export async function createComment(input: CreateCommentInput): Promise<ChoreComment> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is creating a new comment on a chore and persisting it in the database.
    // Should validate that the user is a member of the household that contains the chore.
    return Promise.resolve({
        id: 0, // Placeholder ID
        chore_id: input.chore_id,
        user_id: input.user_id,
        content: input.content,
        created_at: new Date(),
        updated_at: new Date()
    } as ChoreComment);
}