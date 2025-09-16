import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ChoreBoard } from '@/components/ChoreBoard';
import { CreateChore } from '@/components/CreateChore';
import { ChoreComments } from '@/components/ChoreComments';
import { HouseholdMembers } from '@/components/HouseholdMembers';
import { trpc } from '@/utils/trpc';
import type { User, Household, Chore, HouseholdMember } from '../../../server/src/schema';
import { Plus, MessageSquare, Calendar } from 'lucide-react';

interface HouseholdWorkspaceProps {
  household: Household;
  currentUser: User;
}

export function HouseholdWorkspace({ household, currentUser }: HouseholdWorkspaceProps) {
  const [chores, setChores] = useState<Chore[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [selectedChore, setSelectedChore] = useState<Chore | null>(null);
  const [showCreateChore, setShowCreateChore] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [isLoading, setIsLoading] = useState(false);

  const loadChores = useCallback(async () => {
    setIsLoading(true);
    try {
      const householdChores = await trpc.getHouseholdChores.query({
        household_id: household.id,
        status: activeTab === 'all' ? undefined : (activeTab as 'to_do' | 'in_progress' | 'done'),
      });
      setChores(householdChores);
    } catch (error) {
      console.error('Failed to load chores:', error);
    } finally {
      setIsLoading(false);
    }
  }, [household.id, activeTab]);

  const loadMembers = useCallback(async () => {
    try {
      const householdMembers = await trpc.getHouseholdMembers.query({
        householdId: household.id,
      });
      setMembers(householdMembers);
    } catch (error) {
      console.error('Failed to load members:', error);
    }
  }, [household.id]);

  useEffect(() => {
    loadChores();
  }, [loadChores]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleChoreCreated = (chore: Chore) => {
    setChores((prev: Chore[]) => [...prev, chore]);
    setShowCreateChore(false);
  };

  const handleChoreUpdated = (updatedChore: Chore) => {
    setChores((prev: Chore[]) =>
      prev.map((chore: Chore) =>
        chore.id === updatedChore.id ? updatedChore : chore
      )
    );
  };

  const handleChoreDeleted = (choreId: number) => {
    setChores((prev: Chore[]) => prev.filter((chore: Chore) => chore.id !== choreId));
    if (selectedChore?.id === choreId) {
      setSelectedChore(null);
    }
  };

  const handleChoreReordered = async (reorderedChores: Chore[]) => {
    // Optimistic update
    setChores(reorderedChores);

    try {
      await trpc.reorderChores.mutate({
        household_id: household.id,
        chore_orders: reorderedChores.map((chore: Chore, index: number) => ({
          id: chore.id,
          order_index: index,
        })),
      });
    } catch (error) {
      console.error('Failed to reorder chores:', error);
      // Revert on error
      loadChores();
    }
  };

  const getChoreCountsByStatus = () => {
    const counts = {
      all: chores.length,
      to_do: chores.filter((chore: Chore) => chore.status === 'to_do').length,
      in_progress: chores.filter((chore: Chore) => chore.status === 'in_progress').length,
      done: chores.filter((chore: Chore) => chore.status === 'done').length,
    };
    return counts;
  };

  const counts = getChoreCountsByStatus();

  return (
    <div className="space-y-6">
      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-4">
          <Dialog open={showCreateChore} onOpenChange={setShowCreateChore}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Chore
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Chore</DialogTitle>
                <DialogDescription>
                  Add a new chore for your household members.
                </DialogDescription>
              </DialogHeader>
              <CreateChore
                household={household}
                currentUser={currentUser}
                members={members}
                onChoreCreated={handleChoreCreated}
              />
            </DialogContent>
          </Dialog>

          <HouseholdMembers household={household} members={members} />
        </div>

        {selectedChore && (
          <Dialog open={showComments} onOpenChange={setShowComments}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <MessageSquare className="w-4 h-4 mr-2" />
                Comments
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{selectedChore.title}</DialogTitle>
                <DialogDescription>
                  Comments and discussion for this chore
                </DialogDescription>
              </DialogHeader>
              <ChoreComments
                chore={selectedChore}
                currentUser={currentUser}
                members={members}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Chore Board */}
      <div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="all" className="flex items-center gap-2">
              All
              {counts.all > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {counts.all}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="to_do" className="flex items-center gap-2">
              To Do
              {counts.to_do > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {counts.to_do}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="flex items-center gap-2">
              In Progress
              {counts.in_progress > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {counts.in_progress}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="done" className="flex items-center gap-2">
              Done
              {counts.done > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {counts.done}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            <ChoreBoard
              chores={chores.filter((chore: Chore) =>
                activeTab === 'all' ? true : chore.status === activeTab
              )}
              members={members}
              currentUser={currentUser}
              onChoreUpdated={handleChoreUpdated}
              onChoreDeleted={handleChoreDeleted}
              onChoreReordered={handleChoreReordered}
              onChoreSelected={setSelectedChore}
              isLoading={isLoading}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Empty State */}
      {chores.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <Calendar className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No chores yet! 🎉</h3>
          <p className="text-gray-500 mb-6">Create your first chore to get started with household management.</p>
          <Button onClick={() => setShowCreateChore(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add First Chore
          </Button>
        </div>
      )}
    </div>
  );
}