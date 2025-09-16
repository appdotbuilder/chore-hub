import { useState } from 'react';
import { ChoreCard } from '@/components/ChoreCard';
import type { Chore, HouseholdMember, User } from '../../../server/src/schema';

interface ChoreBoardProps {
  chores: Chore[];
  members: HouseholdMember[];
  currentUser: User;
  onChoreUpdated: (chore: Chore) => void;
  onChoreDeleted: (choreId: number) => void;
  onChoreReordered: (reorderedChores: Chore[]) => void;
  onChoreSelected: (chore: Chore | null) => void;
  isLoading: boolean;
}

export function ChoreBoard({
  chores,
  members,
  currentUser,
  onChoreUpdated,
  onChoreDeleted,
  onChoreReordered,
  onChoreSelected,
  isLoading,
}: ChoreBoardProps) {
  const [draggedChore, setDraggedChore] = useState<Chore | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, chore: Chore) => {
    setDraggedChore(chore);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (!draggedChore) return;

    const dragIndex = chores.findIndex((chore: Chore) => chore.id === draggedChore.id);
    if (dragIndex === -1 || dragIndex === dropIndex) {
      setDraggedChore(null);
      setDragOverIndex(null);
      return;
    }

    // Create new array with reordered chores
    const newChores = [...chores];
    const [removed] = newChores.splice(dragIndex, 1);
    newChores.splice(dropIndex, 0, removed);

    // Update order_index for all chores
    const reorderedChores = newChores.map((chore: Chore, index: number) => ({
      ...chore,
      order_index: index,
    }));

    onChoreReordered(reorderedChores);
    setDraggedChore(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedChore(null);
    setDragOverIndex(null);
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-48 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (chores.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No chores in this category.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {chores.map((chore: Chore, index: number) => (
        <div
          key={chore.id}
          className={`transition-all duration-200 ${
            dragOverIndex === index ? 'scale-105 shadow-lg' : ''
          } ${draggedChore?.id === chore.id ? 'opacity-50' : ''}`}
          draggable
          onDragStart={(e: React.DragEvent) => handleDragStart(e, chore)}
          onDragOver={(e: React.DragEvent) => handleDragOver(e, index)}
          onDragLeave={handleDragLeave}
          onDrop={(e: React.DragEvent) => handleDrop(e, index)}
          onDragEnd={handleDragEnd}
        >
          <ChoreCard
            chore={chore}
            members={members}
            currentUser={currentUser}
            onChoreUpdated={onChoreUpdated}
            onChoreDeleted={onChoreDeleted}
            onChoreSelected={onChoreSelected}
          />
        </div>
      ))}
    </div>
  );
}