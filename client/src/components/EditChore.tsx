import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { trpc } from '@/utils/trpc';
import type { Chore, HouseholdMember, UpdateChoreInput } from '../../../server/src/schema';
import { CalendarIcon, User as UserIcon } from 'lucide-react';
// Simple date formatting utility
const formatDate = (date: Date) => {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

interface EditChoreProps {
  chore: Chore;
  members: HouseholdMember[];
  onChoreUpdated: (chore: Chore) => void;
}

export function EditChore({ chore, members, onChoreUpdated }: EditChoreProps) {
  const [formData, setFormData] = useState<UpdateChoreInput>({
    id: chore.id,
    title: chore.title,
    description: chore.description,
    assigned_to: chore.assigned_to,
    status: chore.status,
    due_date: chore.due_date,
    priority: chore.priority,
  });
  const [dueDate, setDueDate] = useState<Date | undefined>(
    chore.due_date ? new Date(chore.due_date) : undefined
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const updateData = {
        ...formData,
        due_date: dueDate || null,
      };
      const updatedChore = await trpc.updateChore.mutate(updateData);
      onChoreUpdated(updatedChore);
    } catch (error) {
      console.error('Failed to update chore:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="edit-chore-title">Title</Label>
        <Input
          id="edit-chore-title"
          type="text"
          value={formData.title || ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: UpdateChoreInput) => ({ ...prev, title: e.target.value }))
          }
          placeholder="What needs to be done?"
          required
        />
      </div>

      <div>
        <Label htmlFor="edit-chore-description">Description</Label>
        <Textarea
          id="edit-chore-description"
          value={formData.description || ''}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFormData((prev: UpdateChoreInput) => ({
              ...prev,
              description: e.target.value || null
            }))
          }
          placeholder="Additional details about the chore..."
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Priority</Label>
          <Select
            value={formData.priority || 'medium'}
            onValueChange={(value: 'low' | 'medium' | 'high') =>
              setFormData((prev: UpdateChoreInput) => ({ ...prev, priority: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Status</Label>
          <Select
            value={formData.status || 'to_do'}
            onValueChange={(value: 'to_do' | 'in_progress' | 'done') =>
              setFormData((prev: UpdateChoreInput) => ({ ...prev, status: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="to_do">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Assignee</Label>
        <Select
          value={formData.assigned_to?.toString() || 'unassigned'}
          onValueChange={(value: string) =>
            setFormData((prev: UpdateChoreInput) => ({
              ...prev,
              assigned_to: value === 'unassigned' ? null : parseInt(value)
            }))
          }
        >
          <SelectTrigger>
            <SelectValue>
              {formData.assigned_to ? (
                <div className="flex items-center gap-2">
                  <Avatar className="w-5 h-5">
                    <AvatarFallback className="text-xs">
                      {formData.assigned_to.toString().charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span>Member {formData.assigned_to}</span>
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

      <div>
        <Label>Due Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dueDate ? formatDate(dueDate) : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={dueDate}
              onSelect={setDueDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {dueDate && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDueDate(undefined)}
            className="mt-1 text-xs"
          >
            Clear date
          </Button>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  );
}