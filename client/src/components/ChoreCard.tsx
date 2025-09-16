import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { EditChore } from '@/components/EditChore';
import { trpc } from '@/utils/trpc';
import type { Chore, HouseholdMember, User } from '../../../server/src/schema';
import { Calendar, Clock, Edit, Trash2, User as UserIcon, MessageSquare, GripVertical } from 'lucide-react';

interface ChoreCardProps {
  chore: Chore;
  members: HouseholdMember[];
  currentUser: User;
  onChoreUpdated: (chore: Chore) => void;
  onChoreDeleted: (choreId: number) => void;
  onChoreSelected: (chore: Chore) => void;
}

export function ChoreCard({
  chore,
  members,

  onChoreUpdated,
  onChoreDeleted,
  onChoreSelected,
}: ChoreCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'to_do':
        return 'bg-gray-100 text-gray-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'done':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'to_do':
        return 'To Do';
      case 'in_progress':
        return 'In Progress';
      case 'done':
        return 'Done';
      default:
        return status;
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setIsUpdating(true);
    try {
      const updatedChore = await trpc.updateChore.mutate({
        id: chore.id,
        status: newStatus as 'to_do' | 'in_progress' | 'done',
      });
      onChoreUpdated(updatedChore);
    } catch (error) {
      console.error('Failed to update chore status:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAssigneeChange = async (newAssigneeId: string) => {
    setIsUpdating(true);
    try {
      const updatedChore = await trpc.updateChore.mutate({
        id: chore.id,
        assigned_to: newAssigneeId === 'unassigned' ? null : parseInt(newAssigneeId),
      });
      onChoreUpdated(updatedChore);
    } catch (error) {
      console.error('Failed to update chore assignee:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    try {
      await trpc.deleteChore.mutate({ choreId: chore.id });
      onChoreDeleted(chore.id);
    } catch (error) {
      console.error('Failed to delete chore:', error);
    }
  };

  const handleEdit = (updatedChore: Chore) => {
    onChoreUpdated(updatedChore);
    setShowEditDialog(false);
  };

  const assignedMember = members.find((member: HouseholdMember) => member.user_id === chore.assigned_to);

  const formatDate = (date: Date | null) => {
    if (!date) return null;
    const today = new Date();
    const choreDate = new Date(date);
    const isOverdue = choreDate < today && chore.status !== 'done';
    const isToday = choreDate.toDateString() === today.toDateString();
    
    return {
      formatted: choreDate.toLocaleDateString(),
      isOverdue,
      isToday,
    };
  };

  const dueDateInfo = formatDate(chore.due_date);

  return (
    <Card className="group hover:shadow-md transition-shadow cursor-pointer" onClick={() => onChoreSelected(chore)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-2">
            <CardTitle className="text-lg font-semibold line-clamp-2">
              {chore.title}
            </CardTitle>
            {chore.description && (
              <CardDescription className="mt-1 line-clamp-2">
                {chore.description}
              </CardDescription>
            )}
          </div>
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical className="w-4 h-4 text-gray-400" />
            <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                >
                  <Edit className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Edit Chore</DialogTitle>
                  <DialogDescription>
                    Update the details of this chore.
                  </DialogDescription>
                </DialogHeader>
                <EditChore
                  chore={chore}
                  members={members}
                  onChoreUpdated={handleEdit}
                />
              </DialogContent>
            </Dialog>
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Chore</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{chore.title}"? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-3">
          <Badge className={getStatusColor(chore.status)}>
            {getStatusLabel(chore.status)}
          </Badge>
          <Badge variant="outline" className={getPriorityColor(chore.priority)}>
            {chore.priority}
          </Badge>
          {dueDateInfo && (
            <Badge 
              variant="outline" 
              className={`flex items-center gap-1 ${
                dueDateInfo.isOverdue ? 'text-red-600 border-red-600' :
                dueDateInfo.isToday ? 'text-orange-600 border-orange-600' :
                'text-gray-600'
              }`}
            >
              <Calendar className="w-3 h-3" />
              {dueDateInfo.isToday ? 'Today' : dueDateInfo.formatted}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        {/* Status Selector */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Status</label>
          <Select value={chore.status} onValueChange={handleStatusChange} disabled={isUpdating}>
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="to_do">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Assignee Selector */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">Assignee</label>
          <Select 
            value={chore.assigned_to?.toString() || 'unassigned'} 
            onValueChange={handleAssigneeChange}
            disabled={isUpdating}
          >
            <SelectTrigger className="h-8">
              <SelectValue>
                {assignedMember ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="w-5 h-5">
                      <AvatarFallback className="text-xs">
                        {assignedMember?.user_id.toString().charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">Member {assignedMember?.user_id || 'Unknown'}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-gray-500">
                    <UserIcon className="w-4 h-4" />
                    <span>Unassigned</span>
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unassigned">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4" />
                  <span>Unassigned</span>
                </div>
              </SelectItem>
              {members.map((member: HouseholdMember) => (
                <SelectItem key={member.id} value={member.user_id.toString()}>
                  <div className="flex items-center gap-2">
                    <Avatar className="w-5 h-5">
                      <AvatarFallback className="text-xs">
                        {member.user_id.toString().charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span>Member {member.user_id}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Created {chore.created_at.toLocaleDateString()}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChoreSelected(chore)}
            className="h-6 px-2 text-xs"
          >
            <MessageSquare className="w-3 h-3 mr-1" />
            Comments
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}