import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trpc } from '@/utils/trpc';
import type { User, Household, JoinHouseholdInput } from '../../../server/src/schema';

interface JoinHouseholdProps {
  currentUser: User;
  onHouseholdJoined: (household: Household) => void;
}

export function JoinHousehold({ currentUser, onHouseholdJoined }: JoinHouseholdProps) {
  const [formData, setFormData] = useState<JoinHouseholdInput>({
    invite_code: '',
    user_id: currentUser.id,
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const member = await trpc.joinHousehold.mutate(formData);
      // Since the API returns a HouseholdMember, we need to create a placeholder household
      // In a real implementation, the handler should return the full household data
      const placeholderHousehold: Household = {
        id: member.household_id,
        name: 'Household', // Placeholder - should be fetched from API
        description: null,
        invite_code: formData.invite_code,
        created_by: 0, // Placeholder
        created_at: new Date(),
        updated_at: new Date(),
      };
      onHouseholdJoined(placeholderHousehold);
      // Reset form
      setFormData({
        invite_code: '',
        user_id: currentUser.id,
      });
    } catch (error) {
      console.error('Failed to join household:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="invite-code">Invite Code</Label>
        <Input
          id="invite-code"
          type="text"
          value={formData.invite_code}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: JoinHouseholdInput) => ({ ...prev, invite_code: e.target.value }))
          }
          placeholder="Enter the 6-10 character invite code"
          required
          className="uppercase tracking-wider font-mono"
        />
        <p className="text-sm text-gray-500 mt-1">
          Ask a household member to share their invite code with you.
        </p>
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? 'Joining...' : 'Join Household'}
      </Button>
    </form>
  );
}