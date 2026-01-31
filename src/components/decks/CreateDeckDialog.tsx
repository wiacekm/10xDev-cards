/**
 * CreateDeckDialog - Dialog for creating a new deck
 *
 * NOTE: Currently only manual decks are supported. Dynamic deck UI is present
 * but disabled until the backend schema is updated.
 */

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Info } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDeckMutations } from "./hooks";
import { MAX_DECK_NAME_LENGTH, MAX_DECK_DESCRIPTION_LENGTH } from "@/lib/validation/deck.validation";
import type { CreateDeckDialogProps, CreateDeckCommand } from "./types";

// Form validation schema (simplified for manual decks only)
const CreateDeckFormSchema = z.object({
  name: z
    .string()
    .min(1, "Nazwa jest wymagana")
    .max(MAX_DECK_NAME_LENGTH, `Nazwa może mieć maksymalnie ${MAX_DECK_NAME_LENGTH} znaków`),
  description: z
    .string()
    .max(MAX_DECK_DESCRIPTION_LENGTH, `Opis może mieć maksymalnie ${MAX_DECK_DESCRIPTION_LENGTH} znaków`),
});

type FormData = z.infer<typeof CreateDeckFormSchema>;

/**
 * Dialog for creating a new manual deck
 */
export function CreateDeckDialog({
  open,
  onOpenChange,
  availableTags: _availableTags,
  onSuccess,
}: CreateDeckDialogProps) {
  void _availableTags; // Preserved for future dynamic deck support
  const { createDeck } = useDeckMutations();

  // Form setup
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(CreateDeckFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const nameValue = watch("name");
  const descriptionValue = watch("description");

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      reset();
    }
  }, [open, reset]);

  /**
   * Handle form submission
   */
  const onSubmit = async (data: FormData) => {
    try {
      const command: CreateDeckCommand = {
        name: data.name.trim(),
        description: data.description?.trim() || undefined,
        type: "manual",
      };

      await createDeck.mutateAsync(command);
      toast.success("Talia została utworzona");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error("Nie udało się utworzyć talii");
      // eslint-disable-next-line no-console -- log for debugging create deck errors
      console.error("Create deck error:", error);
    }
  };

  const isFormValid = nameValue?.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]" data-testid="deck-dialog">
        <DialogHeader>
          <DialogTitle>Utwórz nową talię</DialogTitle>
          <DialogDescription>
            Utwórz talię, do której będziesz mógł ręcznie dodawać karty z biblioteki.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name field */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Nazwa <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Nazwa talii"
              {...register("name")}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              data-testid="deck-dialog-name"
            />
            <div className="flex justify-between text-xs">
              {errors.name ? (
                <p id="name-error" className="text-destructive" role="alert">
                  {errors.name.message}
                </p>
              ) : (
                <span />
              )}
              <span className="text-muted-foreground">
                {nameValue?.length || 0}/{MAX_DECK_NAME_LENGTH}
              </span>
            </div>
          </div>

          {/* Description field */}
          <div className="space-y-2">
            <Label htmlFor="description">Opis</Label>
            <Textarea
              id="description"
              placeholder="Opcjonalny opis talii"
              {...register("description")}
              rows={3}
              data-testid="deck-dialog-description"
            />
            <div className="flex justify-end text-xs">
              <span className="text-muted-foreground">
                {descriptionValue?.length || 0}/{MAX_DECK_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          {/* Info about dynamic decks */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Talie dynamiczne (automatycznie zawierające karty z wybranymi tagami) będą dostępne w przyszłej
              aktualizacji.
            </AlertDescription>
          </Alert>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting || createDeck.isPending}
              data-testid="deck-dialog-cancel"
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              disabled={!isFormValid || isSubmitting || createDeck.isPending}
              data-testid="deck-dialog-submit"
            >
              {(isSubmitting || createDeck.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Utwórz talię
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
