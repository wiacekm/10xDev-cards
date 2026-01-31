/**
 * TagSelector - Multi-select combobox for tags in flashcard detail view
 *
 * Similar to the one in generate view but works with tag IDs
 * instead of TagReference objects.
 */

import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import type { TagSelectorProps } from "./types";

/**
 * TagSelector component for flashcard detail view
 *
 * @param availableTags - All available tags to choose from
 * @param selectedTagIds - Currently selected tag IDs
 * @param onChange - Callback when tag selection changes
 * @param isLoading - Whether tags are being loaded
 */
export function TagSelector({ availableTags, selectedTagIds, onChange, isLoading = false }: TagSelectorProps) {
  const [open, setOpen] = React.useState(false);
  const contentId = React.useId();

  /**
   * Get selected tags with their names
   */
  const selectedTags = React.useMemo(() => {
    return availableTags.filter((tag) => selectedTagIds.includes(tag.id));
  }, [availableTags, selectedTagIds]);

  /**
   * Check if a tag is selected
   */
  const isSelected = React.useCallback((tagId: string) => selectedTagIds.includes(tagId), [selectedTagIds]);

  /**
   * Toggle tag selection
   */
  const toggleTag = React.useCallback(
    (tagId: string) => {
      if (isSelected(tagId)) {
        onChange(selectedTagIds.filter((id) => id !== tagId));
      } else {
        onChange([...selectedTagIds, tagId]);
      }
    },
    [selectedTagIds, onChange, isSelected]
  );

  /**
   * Remove a specific tag
   */
  const removeTag = React.useCallback(
    (tagId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      onChange(selectedTagIds.filter((id) => id !== tagId));
    },
    [selectedTagIds, onChange]
  );

  /**
   * Clear all tags
   */
  const clearAll = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange([]);
    },
    [onChange]
  );

  // Filter only active tags
  const activeTags = React.useMemo(() => availableTags.filter((tag) => tag.is_active), [availableTags]);

  const handleTriggerKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!isLoading) setOpen((prev) => !prev);
      }
    },
    [isLoading]
  );

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Tagi</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div
            role="combobox"
            aria-expanded={open}
            aria-controls={contentId}
            aria-label="Wybierz tagi"
            aria-disabled={isLoading}
            tabIndex={isLoading ? -1 : 0}
            onKeyDown={handleTriggerKeyDown}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full justify-between h-auto min-h-10 cursor-pointer flex items-center",
              isLoading && "pointer-events-none opacity-50"
            )}
          >
            <div className="flex flex-wrap gap-1 flex-1">
              {selectedTags.length === 0 ? (
                <span className="text-muted-foreground">{isLoading ? "Ładowanie tagów..." : "Wybierz tagi..."}</span>
              ) : (
                selectedTags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="mr-1 mb-0.5">
                    {tag.name}
                    <button
                      type="button"
                      className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      onClick={(e) => removeTag(tag.id, e)}
                      aria-label={`Usuń tag ${tag.name}`}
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
                  aria-label="Wyczyść wszystkie tagi"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              )}
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </div>
          </div>
        </PopoverTrigger>
        <PopoverContent id={contentId} className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Szukaj tagów..." />
            <CommandList>
              <CommandEmpty>Nie znaleziono tagów.</CommandEmpty>
              <CommandGroup>
                {activeTags.map((tag) => (
                  <CommandItem key={tag.id} value={tag.name} onSelect={() => toggleTag(tag.id)}>
                    <Check className={cn("mr-2 h-4 w-4", isSelected(tag.id) ? "opacity-100" : "opacity-0")} />
                    {tag.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
