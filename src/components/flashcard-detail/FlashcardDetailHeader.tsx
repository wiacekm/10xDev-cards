/**
 * FlashcardDetailHeader - Header component with title and actions menu
 *
 * Displays the page title and action dropdown menu with
 * rollback and history options.
 */

import { MoreHorizontal, History, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ActionDropdownMenuProps } from './types';

interface FlashcardDetailHeaderProps {
  hasBackup: boolean;
  onRollbackClick: () => void;
}

/**
 * Header component with title and actions
 */
export function FlashcardDetailHeader({ hasBackup, onRollbackClick }: FlashcardDetailHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold">Edytuj fiszkę</h1>
      <ActionDropdownMenu hasBackup={hasBackup} onRollbackClick={onRollbackClick} />
    </div>
  );
}

/**
 * Action dropdown menu with rollback and history options
 */
function ActionDropdownMenu({ hasBackup, onRollbackClick }: ActionDropdownMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Więcej opcji">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={!hasBackup} className="cursor-pointer">
          <History className="h-4 w-4 mr-2" />
          Zobacz historię
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!hasBackup}
          onClick={onRollbackClick}
          className="cursor-pointer"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Przywróć poprzednią wersję
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
