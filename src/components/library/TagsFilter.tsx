/**
 * TagsFilter - Multi-select filter for tags using Command + Popover
 *
 * Features:
 * - Searchable tag list
 * - Multi-select with checkboxes
 * - Selected tags displayed as badges
 * - Click on badge to remove tag
 */

import { useState, useMemo } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { TagsFilterProps } from './types';

export function TagsFilter({ availableTags, selectedTagIds, onChange }: TagsFilterProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  /**
   * Get selected tag objects
   */
  const selectedTags = useMemo(() => {
    return availableTags.filter((tag) => selectedTagIds.includes(tag.id));
  }, [availableTags, selectedTagIds]);

  /**
   * Toggle tag selection
   */
  const toggleTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onChange(selectedTagIds.filter((id) => id !== tagId));
    } else {
      onChange([...selectedTagIds, tagId]);
    }
  };

  /**
   * Remove tag from selection
   */
  const removeTag = (tagId: string) => {
    onChange(selectedTagIds.filter((id) => id !== tagId));
  };

  /**
   * Filter tags based on search value
   */
  const filteredTags = useMemo(() => {
    if (!searchValue) return availableTags;
    const search = searchValue.toLowerCase();
    return availableTags.filter((tag) => tag.name.toLowerCase().includes(search));
  }, [availableTags, searchValue]);

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label="Wybierz tagi"
            className="w-full sm:w-[200px] justify-between"
          >
            <span className="truncate">
              {selectedTagIds.length > 0
                ? `Tagi (${selectedTagIds.length})`
                : 'Wybierz tagi...'}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder="Szukaj tagów..."
              value={searchValue}
              onValueChange={setSearchValue}
            />
            <CommandList>
              <CommandEmpty>Nie znaleziono tagów.</CommandEmpty>
              <CommandGroup>
                {filteredTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id);
                  return (
                    <CommandItem
                      key={tag.id}
                      value={tag.name}
                      onSelect={() => toggleTag(tag.id)}
                    >
                      <div
                        className={cn(
                          'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'opacity-50 [&_svg]:invisible'
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="truncate">{tag.name}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected tags as badges */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedTags.map((tag) => (
            <Badge
              key={tag.id}
              variant="secondary"
              className="cursor-pointer hover:bg-secondary/80"
              onClick={() => removeTag(tag.id)}
            >
              {tag.name}
              <X className="ml-1 h-3 w-3" aria-hidden="true" />
              <span className="sr-only">Usuń tag {tag.name}</span>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
