import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Chore, User, HouseholdMember, ChoreComment, CreateCommentInput } from '../../../server/src/schema';
import { Send, MessageSquare } from 'lucide-react';

interface ChoreCommentsProps {
  chore: Chore;
  currentUser: User;
  members: HouseholdMember[];
}

export function ChoreComments({ chore, currentUser, members }: ChoreCommentsProps) {
  const [comments, setComments] = useState<ChoreComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadComments = useCallback(async () => {
    setIsLoading(true);
    try {
      const choreComments = await trpc.getChoreComments.query({
        chore_id: chore.id,
      });
      setComments(choreComments);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setIsLoading(false);
    }
  }, [chore.id]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    try {
      const commentData: CreateCommentInput = {
        chore_id: chore.id,
        user_id: currentUser.id,
        content: newComment.trim(),
      };
      
      const comment = await trpc.createComment.mutate(commentData);
      setComments((prev: ChoreComment[]) => [...prev, comment]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to create comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMemberName = (userId: number) => {
    const member = members.find((m: HouseholdMember) => m.user_id === userId);
    return member ? `Member ${userId}` : `User ${userId}`;
  };

  return (
    <div className="space-y-4">
      {/* Comments List */}
      <div className="max-h-96">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex space-x-3 animate-pulse">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-8">
            <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900 mb-1">No comments yet</h3>
            <p className="text-sm text-gray-500">Be the first to add a comment about this chore.</p>
          </div>
        ) : (
          <ScrollArea className="max-h-96">
            <div className="space-y-4">
              {comments.map((comment: ChoreComment) => (
                <div key={comment.id} className="flex space-x-3">
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarFallback className="text-xs">
                      {comment.user_id.toString().charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        {getMemberName(comment.user_id)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {comment.created_at.toLocaleDateString()} at{' '}
                        {comment.created_at.toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                      {comment.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Add Comment Form */}
      <Separator />
      
      <form onSubmit={handleSubmitComment} className="space-y-3">
        <div className="flex space-x-3">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarFallback className="text-xs">
              {currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Textarea
              value={newComment}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              rows={3}
              disabled={isSubmitting}
              className="resize-none"
            />
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button 
            type="submit" 
            disabled={isSubmitting || !newComment.trim()}
            size="sm"
          >
            {isSubmitting ? (
              'Posting...'
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Post Comment
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}