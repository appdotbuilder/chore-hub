import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/utils/trpc';
import type { User, Household, CreateHouseholdInput } from '../../../server/src/schema';

interface CreateHouseholdProps {
  currentUser: User;
  onHouseholdCreated: (household: Household) => void;
}

export function CreateHousehold({ currentUser, onHouseholdCreated }: CreateHouseholdProps) {
  const [formData, setFormData] = useState<CreateHouseholdInput>({
    name: '',
    description: null,
    created_by: currentUser.id,
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const household = await trpc.createHousehold.mutate(formData);
      onHouseholdCreated(household);
      // Reset form
      setFormData({
        name: '',
        description: null,
        created_by: currentUser.id,
      });
    } catch (error) {
      console.error('Failed to create household:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="household-name">Household Name</Label>
        <Input
          id="household-name"
          type="text"
          value={formData.name}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateHouseholdInput) => ({ ...prev, name: e.target.value }))
          }
          placeholder="e.g., Smith Family Home, Roommate House"
          required
        />
      </div>

      <div>
        <Label htmlFor="household-description">Description (Optional)</Label>
        <Textarea
          id="household-description"
          value={formData.description || ''}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFormData((prev: CreateHouseholdInput) => ({
              ...prev,
              description: e.target.value || null
            }))
          }
          placeholder="Brief description of your household..."
          rows={3}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? 'Creating...' : 'Create Household'}
      </Button>
    </form>
  );
}