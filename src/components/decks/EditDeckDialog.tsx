/**
 * EditDeckDialog - Dialog for editing an existing deck
 *
 * NOTE: Currently only manual decks are supported.
 */

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useDeckMutations } from './hooks';
import {
  MAX_DECK_NAME_LENGTH,
  MAX_DECK_DESCRIPTION_LENGTH,
} from '@/lib/validation/deck.validation';
import type { EditDeckDialogProps, UpdateDeckCommand } from './types';
import { DECK_TYPE_BADGE_CONFIG } from './types';

// Form validation schema
const UpdateDeckFormSchema = z.object({
  name: z
    .string()
    .min(1, 'Nazwa jest wymagana')
    .max(MAX_DECK_NAME_LENGTH, `Nazwa może mieć maksymalnie ${MAX_DECK_NAME_LENGTH} znaków`),
  description: z
    .string()
    .max(MAX_DECK_DESCRIPTION_LENGTH, `Opis może mieć maksymalnie ${MAX_DECK_DESCRIPTION_LENGTH} znaków`),
});

type FormData = z.infer<typeof UpdateDeckFormSchema>;

/**
 * Dialog for editing an existing deck
 */
export function EditDeckDialog({
  open,
  onOpenChange,
  deck,
  availableTags: _availableTags, // Preserved for future dynamic deck support
  onSuccess,
}: EditDeckDialogProps) {
  // Mutation hook
  const { updateDeck } = useDeckMutations();

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(UpdateDeckFormSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const nameValue = watch('name');
  const descriptionValue = watch('description');

  // Initialize form when deck changes
  useEffect(() => {
    if (deck && open) {
      reset({
        name: deck.name,
        description: deck.description || '',
      });
    }
  }, [deck, open, reset]);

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
    if (!deck) return;

    try {
      const command: UpdateDeckCommand = {};

      const trimmedName = data.name.trim();
      const trimmedDescription = data.description?.trim() || '';

      // Only include changed fields
      if (trimmedName !== deck.name) {
        command.name = trimmedName;
      }
      if (trimmedDescription !== (deck.description || '')) {
        command.description = trimmedDescription || undefined;
      }

      // Check if anything changed
      if (Object.keys(command).length === 0) {
        toast.info('Brak zmian do zapisania');
        onOpenChange(false);
        return;
      }

      await updateDeck.mutateAsync({ id: deck.id, data: command });
      toast.success('Talia została zaktualizowana');
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error('Nie udało się zaktualizować talii');
      console.error('Update deck error:', error);
    }
  };

  if (!deck) return null;

  const typeConfig = DECK_TYPE_BADGE_CONFIG[deck.type];
  const isFormValid = nameValue?.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edytuj talię</DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <span>Edytujesz talię typu:</span>
            <Badge variant={typeConfig.variant} className={typeConfig.className}>
              {typeConfig.label}
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name field */}
          <div className="space-y-2">
            <Label htmlFor="edit-name">
              Nazwa <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-name"
              placeholder="Nazwa talii"
              {...register('name')}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'edit-name-error' : undefined}
            />
            <div className="flex justify-between text-xs">
              {errors.name ? (
                <p id="edit-name-error" className="text-destructive" role="alert">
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
            <Label htmlFor="edit-description">Opis</Label>
            <Textarea
              id="edit-description"
              placeholder="Opcjonalny opis talii"
              {...register('description')}
              rows={3}
            />
            <div className="flex justify-end text-xs">
              <span className="text-muted-foreground">
                {descriptionValue?.length || 0}/{MAX_DECK_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting || updateDeck.isPending}
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              disabled={!isFormValid || !isDirty || isSubmitting || updateDeck.isPending}
            >
              {(isSubmitting || updateDeck.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Zapisz zmiany
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
