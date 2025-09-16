import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { HouseholdWorkspace } from '@/components/HouseholdWorkspace';
import { UserSetup } from '@/components/UserSetup';
import { CreateHousehold } from '@/components/CreateHousehold';
import { JoinHousehold } from '@/components/JoinHousehold';
import type { User, Household } from '../../server/src/schema';
import { Users, Home, Plus, Settings } from 'lucide-react';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [selectedHousehold, setSelectedHousehold] = useState<Household | null>(null);

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);

  const loadUserHouseholds = useCallback(async (userId: number) => {
    try {
      const userHouseholds = await trpc.getUserHouseholds.query({ user_id: userId });
      setHouseholds(userHouseholds);
      if (userHouseholds.length > 0 && !selectedHousehold) {
        setSelectedHousehold(userHouseholds[0]);
      }
    } catch (error) {
      console.error('Failed to load households:', error);
    }
  }, [selectedHousehold]);

  useEffect(() => {
    if (currentUser) {
      loadUserHouseholds(currentUser.id);
    }
  }, [currentUser, loadUserHouseholds]);

  const handleUserCreated = (user: User) => {
    setCurrentUser(user);
  };

  const handleHouseholdCreated = async (household: Household) => {
    setHouseholds((prev: Household[]) => [...prev, household]);
    setSelectedHousehold(household);
    setShowCreateDialog(false);
  };

  const handleHouseholdJoined = async (household: Household) => {
    setHouseholds((prev: Household[]) => [...prev, household]);
    setSelectedHousehold(household);
    setShowJoinDialog(false);
  };

  // Show user setup if no current user
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <Home className="w-8 h-8 text-indigo-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">ChoreFlow</h1>
            <p className="text-gray-600">Organize your household, one chore at a time</p>
          </div>
          <UserSetup onUserCreated={handleUserCreated} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <Home className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">ChoreFlow</h1>
            </div>

            <div className="flex items-center space-x-4">
              {/* Household Selector */}
              {households.length > 0 && (
                <div className="hidden sm:block">
                  <select
                    value={selectedHousehold?.id || ''}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                      const household = households.find(h => h.id === parseInt(e.target.value));
                      setSelectedHousehold(household || null);
                    }}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    {households.map((household: Household) => (
                      <option key={household.id} value={household.id}>
                        {household.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* User Avatar */}
              <div className="flex items-center space-x-2">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={currentUser.avatar_url || ''} alt={currentUser.name} />
                  <AvatarFallback>{currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-sm font-medium text-gray-700">{currentUser.name}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {households.length === 0 ? (
          /* No Households - Onboarding */
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <Users className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Welcome to ChoreFlow! 🏠</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Get started by creating a new household or joining an existing one with an invite code.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="w-5 h-5 mr-2" />
                    Create Household
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Household</DialogTitle>
                    <DialogDescription>
                      Set up a new household workspace for your family or roommates.
                    </DialogDescription>
                  </DialogHeader>
                  <CreateHousehold 
                    currentUser={currentUser} 
                    onHouseholdCreated={handleHouseholdCreated}
                  />
                </DialogContent>
              </Dialog>

              <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
                <DialogTrigger asChild>
                  <Button size="lg" variant="outline">
                    <Users className="w-5 h-5 mr-2" />
                    Join Household
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Join Household</DialogTitle>
                    <DialogDescription>
                      Enter an invite code to join an existing household.
                    </DialogDescription>
                  </DialogHeader>
                  <JoinHousehold 
                    currentUser={currentUser} 
                    onHouseholdJoined={handleHouseholdJoined}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        ) : selectedHousehold ? (
          /* Household Workspace */
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
              <div className="mb-4 sm:mb-0">
                <h2 className="text-2xl font-bold text-gray-900">{selectedHousehold.name}</h2>
                {selectedHousehold.description && (
                  <p className="text-gray-600 mt-1">{selectedHousehold.description}</p>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Household
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Household</DialogTitle>
                      <DialogDescription>
                        Set up a new household workspace for your family or roommates.
                      </DialogDescription>
                    </DialogHeader>
                    <CreateHousehold 
                      currentUser={currentUser} 
                      onHouseholdCreated={handleHouseholdCreated}
                    />
                  </DialogContent>
                </Dialog>

                <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Users className="w-4 h-4 mr-2" />
                      Join Household
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Join Household</DialogTitle>
                      <DialogDescription>
                        Enter an invite code to join an existing household.
                      </DialogDescription>
                    </DialogHeader>
                    <JoinHousehold 
                      currentUser={currentUser} 
                      onHouseholdJoined={handleHouseholdJoined}
                    />
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Settings className="w-4 h-4" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Household Settings</SheetTitle>
                      <SheetDescription>
                        Manage your household settings and invite code.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-6 space-y-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700">Invite Code</label>
                        <div className="mt-1 flex items-center space-x-2">
                          <code className="px-3 py-2 bg-gray-100 rounded-md text-sm font-mono">
                            {selectedHousehold.invite_code}
                          </code>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => navigator.clipboard.writeText(selectedHousehold.invite_code)}
                          >
                            Copy
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Share this code with others to invite them to this household.
                        </p>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>

            <HouseholdWorkspace 
              household={selectedHousehold} 
              currentUser={currentUser}
            />
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">Select a household to get started</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;