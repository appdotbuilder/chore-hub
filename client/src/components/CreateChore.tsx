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
import type { User, Household, Chore, HouseholdMember, CreateChoreInput } from '../../../server/src/schema';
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

interface CreateChoreProps {
  household: Household;
  currentUser: User;
  members: HouseholdMember[];
  onChoreCreated: (chore: Chore) => void;
}

export function CreateChore({ household, currentUser, members, onChoreCreated }: CreateChoreProps) {
  const [formData, setFormData] = useState<CreateChoreInput>({
    title: '',
    description: null,
    household_id: household.id,
    assigned_to: null,
    created_by: currentUser.id,
    status: 'to_do',
    due_date: null,
    priority: 'medium',
  });
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const choreData = {
        ...formData,
        due_date: dueDate || null,
      };
      const chore = await trpc.createChore.mutate(choreData);
      onChoreCreated(chore);
      // Reset form
      setFormData({
        title: '',
        description: null,
        household_id: household.id,
        assigned_to: null,
        created_by: currentUser.id,
        status: 'to_do',
        due_date: null,
        priority: 'medium',
      });
      setDueDate(undefined);
    } catch (error) {
      console.error('Failed to create chore:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="chore-title">Title</Label>
        <Input
          id="chore-title"
          type="text"
          value={formData.title}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateChoreInput) => ({ ...prev, title: e.target.value }))
          }
          placeholder="What needs to be done?"
          required
        />
      </div>

      <div>
        <Label htmlFor="chore-description">Description (Optional)</Label>
        <Textarea
          id="chore-description"
          value={formData.description || ''}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFormData((prev: CreateChoreInput) => ({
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
            value={formData.priority}
            onValueChange={(value: 'low' | 'medium' | 'high') =>
              setFormData((prev: CreateChoreInput) => ({ ...prev, priority: value }))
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
          <Label>Assignee</Label>
          <Select
            value={formData.assigned_to?.toString() || 'unassigned'}
            onValueChange={(value: string) =>
              setFormData((prev: CreateChoreInput) => ({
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
                        {formData.assigned_to?.toString().charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span>Member {formData.assigned_to || 'Unknown'}</span>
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
      </div>

      <div>
        <Label>Due Date (Optional)</Label>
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
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? 'Creating...' : 'Create Chore'}
      </Button>
    </form>
  );
}