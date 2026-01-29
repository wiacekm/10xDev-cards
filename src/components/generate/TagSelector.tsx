/**
 * TagSelector - Multi-select combobox for tags
 * 
 * Uses Shadcn Command component with Popover for searchable
 * multi-select tag selection.
 */

import * as React from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import type { TagSelectorProps } from './types';
import type { TagReference } from '../../types';

/**
 * TagSelector component
 * 
 * @param selectedTags - Currently selected tags
 * @param availableTags - All available tags to choose from
 * @param onTagsChange - Callback when tags selection changes
 * @param disabled - Whether the selector is disabled
 */
export function TagSelector({
  selectedTags,
  availableTags,
  onTagsChange,
  disabled = false,
}: TagSelectorProps) {
  const [open, setOpen] = React.useState(false);

  /**
   * Check if a tag is selected
   */
  const isSelected = React.useCallback(
    (tagId: string) => selectedTags.some((t) => t.id === tagId),
    [selectedTags]
  );

  /**
   * Toggle tag selection
   */
  const toggleTag = React.useCallback(
    (tagId: string, tagName: string) => {
      if (isSelected(tagId)) {
        onTagsChange(selectedTags.filter((t) => t.id !== tagId));
      } else {
        const newTag: TagReference = { id: tagId, name: tagName };
        onTagsChange([...selectedTags, newTag]);
      }
    },
    [selectedTags, onTagsChange, isSelected]
  );

  /**
   * Remove a specific tag
   */
  const removeTag = React.useCallback(
    (tagId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      onTagsChange(selectedTags.filter((t) => t.id !== tagId));
    },
    [selectedTags, onTagsChange]
  );

  /**
   * Clear all tags
   */
  const clearAll = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onTagsChange([]);
    },
    [onTagsChange]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label="Select tags"
          className="w-full justify-between h-auto min-h-9"
          disabled={disabled}
        >
          <div className="flex flex-wrap gap-1 flex-1">
            {selectedTags.length === 0 ? (
              <span className="text-muted-foreground">Select tags...</span>
            ) : (
              selectedTags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="secondary"
                  className="mr-1 mb-0.5"
                >
                  {tag.name}
                  <button
                    type="button"
                    className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onClick={(e) => removeTag(tag.id, e)}
                    aria-label={`Remove ${tag.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))
            )}
          </div>
          <div className="flex items-center gap-1 ml-2 shrink-0">
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-full p-0.5 hover:bg-muted"
                aria-label="Clear all tags"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Search tags..." />
          <CommandList>
            <CommandEmpty>No tags found.</CommandEmpty>
            <CommandGroup>
              {availableTags.map((tag) => (
                <CommandItem
                  key={tag.id}
                  value={tag.name}
                  onSelect={() => toggleTag(tag.id, tag.name)}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      isSelected(tag.id) ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {tag.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
