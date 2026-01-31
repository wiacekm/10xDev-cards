/**
 * TagsSelector - Multi-select component for tags using Command + Popover
 */

import { useId, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { TagsSelectorProps } from "./types";

/**
 * Multi-select tags component with search functionality
 */
export function TagsSelector({ availableTags, selectedTagIds, onChange, error, id }: TagsSelectorProps) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  // Get selected tag objects
  const selectedTags = availableTags.filter((tag) => selectedTagIds.includes(tag.id));

  /**
   * Toggle tag selection
   */
  const handleToggle = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onChange(selectedTagIds.filter((id) => id !== tagId));
    } else {
      onChange([...selectedTagIds, tagId]);
    }
  };

  /**
   * Remove tag from selection
   */
  const handleRemove = (tagId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedTagIds.filter((id) => id !== tagId));
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={contentId}
            aria-label="Wybierz tagi"
            tabIndex={0}
            onKeyDown={handleTriggerKeyDown}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full justify-between min-h-[40px] h-auto py-2 cursor-pointer flex items-center",
              error && "border-destructive focus-visible:ring-destructive"
            )}
          >
            <div className="flex flex-wrap gap-1">
              {selectedTags.length === 0 ? (
                <span className="text-muted-foreground">Wybierz tagi...</span>
              ) : (
                selectedTags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="mr-1 mb-1">
                    {tag.name}
                    <button
                      type="button"
                      className="ml-1 rounded-full outline-none hover:bg-secondary-foreground/20 focus:ring-2 focus:ring-ring focus:ring-offset-1"
                      onClick={(e) => handleRemove(tag.id, e)}
                      aria-label={`Usuń tag ${tag.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))
              )}
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </div>
        </PopoverTrigger>
        <PopoverContent id={contentId} className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Szukaj tagów..." />
            <CommandList>
              <CommandEmpty>Nie znaleziono tagów.</CommandEmpty>
              <CommandGroup>
                {availableTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id);
                  return (
                    <CommandItem key={tag.id} value={tag.name} onSelect={() => handleToggle(tag.id)}>
                      <Check className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
                      {tag.name}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
