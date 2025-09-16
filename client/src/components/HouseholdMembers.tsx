import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Household, HouseholdMember } from '../../../server/src/schema';
import { Users, Crown, User } from 'lucide-react';

interface HouseholdMembersProps {
  household: Household;
  members: HouseholdMember[];
}

export function HouseholdMembers({ household, members }: HouseholdMembersProps) {
  const getRoleIcon = (role: string) => {
    return role === 'admin' ? <Crown className="w-3 h-3" /> : <User className="w-3 h-3" />;
  };

  const getRoleBadgeColor = (role: string) => {
    return role === 'admin' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800';
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Users className="w-4 h-4 mr-2" />
          Members ({members.length})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Household Members</DialogTitle>
          <DialogDescription>
            People who have access to {household.name}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {members.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                <Users className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-gray-500">No members found</p>
            </div>
          ) : (
            members.map((member: HouseholdMember) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarFallback>
                      {member.user_id.toString().charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">Member {member.user_id}</div>
                    <div className="text-sm text-gray-500">
                      Joined {member.joined_at.toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <Badge className={`flex items-center gap-1 ${getRoleBadgeColor(member.role)}`}>
                  {getRoleIcon(member.role)}
                  {member.role}
                </Badge>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">Invite More People</h4>
          <p className="text-sm text-blue-700 mb-3">
            Share this invite code with others to add them to your household:
          </p>
          <div className="flex items-center space-x-2">
            <code className="flex-1 px-3 py-2 bg-white border rounded-md font-mono text-sm">
              {household.invite_code}
            </code>
            <Button
              size="sm"
              onClick={() => navigator.clipboard.writeText(household.invite_code)}
            >
              Copy
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}