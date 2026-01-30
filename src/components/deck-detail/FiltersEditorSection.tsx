/**
 * FiltersEditorSection - Section for editing dynamic deck tag filters
 *
 * Contains tag selector with live count preview of matching cards.
 * Reuses TagsSelector and LiveCountBadge from decks module.
 */

import { Loader2, Save } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagsSelector } from "@/components/decks/TagsSelector";
import { LiveCountBadge } from "@/components/decks/LiveCountBadge";
import { useDynamicDeckCount } from "@/components/decks/hooks/useDecksQuery";
import { useDebounce } from "@/components/decks/hooks/useDebounce";
import type { TagDTO } from "./types";

// ============================================================================
// TYPES
// ============================================================================

interface FiltersEditorSectionProps {
  availableTags: TagDTO[];
  selectedTagIds: string[];
  onTagsChange: (tagIds: string[]) => void;
  onSave: () => void;
  isSaving: boolean;
  isDirty: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const COUNT_DEBOUNCE_MS = 500;

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Section for editing tag filters with live preview
 */
export function FiltersEditorSection({
  availableTags,
  selectedTagIds,
  onTagsChange,
  onSave,
  isSaving,
  isDirty,
}: FiltersEditorSectionProps) {
  // Debounce tag IDs for count query
  const debouncedTagIds = useDebounce(selectedTagIds, COUNT_DEBOUNCE_MS);

  // Get live count of matching cards
  const { count, isLoading: isCountLoading } = useDynamicDeckCount(debouncedTagIds);

  // Validation
  const hasNoTags = selectedTagIds.length === 0;
  const canSave = !hasNoTags && isDirty && !isSaving;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Filtry talii</CardTitle>
            <CardDescription>
              Wybierz tagi, które określają jakie fiszki należą do tej talii
            </CardDescription>
          </div>
          <LiveCountBadge count={count} isLoading={isCountLoading} />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Tags selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Tagi <span className="text-destructive">*</span>
          </label>
          <TagsSelector
            availableTags={availableTags}
            selectedTagIds={selectedTagIds}
            onChange={onTagsChange}
            error={hasNoTags ? "Wybierz co najmniej jeden tag" : undefined}
          />
          <p className="text-xs text-muted-foreground">
            Fiszki z wybranymi tagami zostaną automatycznie włączone do talii
          </p>
        </div>

        {/* Info about matching cards */}
        {selectedTagIds.length > 0 && !isCountLoading && count !== null && (
          <div className="rounded-md bg-muted/50 p-4">
            <p className="text-sm">
              {count === 0 ? (
                <span className="text-muted-foreground">
                  Brak fiszek pasujących do wybranych tagów
                </span>
              ) : count === 1 ? (
                <>
                  <span className="font-medium text-primary">1</span> fiszka pasuje do
                  wybranych tagów
                </>
              ) : count >= 2 && count <= 4 ? (
                <>
                  <span className="font-medium text-primary">{count}</span> fiszki pasują
                  do wybranych tagów
                </>
              ) : (
                <>
                  <span className="font-medium text-primary">{count}</span> fiszek pasuje
                  do wybranych tagów
                </>
              )}
            </p>
          </div>
        )}

        {/* Save button */}
        <div className="flex justify-end pt-2 border-t">
          <Button onClick={onSave} disabled={!canSave}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Zapisywanie...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                Zapisz filtry
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
