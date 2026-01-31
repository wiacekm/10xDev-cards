/**
 * GenerationForm - Form for flashcard generation input
 *
 * Contains:
 * - Textarea for source text input
 * - Language selector
 * - Card count slider
 * - Generate button
 * - Token estimation display
 */

import * as React from "react";
import { Loader2, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { GenerationFormProps, GenerationFormData } from "./types";
import { FORM_CONSTRAINTS, SUPPORTED_LANGUAGES } from "./types";
import { validateFormField } from "./validation";

/**
 * Estimate tokens from text (rough approximation)
 * Average: ~4 characters per token for English text
 */
function estimateTokens(text: string): number {
  if (!text) return 0;
  // Rough estimation: ~4 chars per token, accounting for whitespace
  return Math.ceil(text.length / 4);
}

/**
 * Custom hook for debounced value
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * GenerationForm component
 *
 * @param onSubmit - Callback when form is submitted
 * @param isGenerating - Whether generation is in progress
 * @param isDisabled - Whether form should be disabled (e.g., limits exceeded)
 * @param availableTags - List of available tags (for future use)
 * @param estimatedTokens - Optional estimated token count
 */
export function GenerationForm({ onSubmit, isGenerating, isDisabled }: GenerationFormProps) {
  // Form state
  const [inputText, setInputText] = React.useState("");
  const [language, setLanguage] = React.useState(FORM_CONSTRAINTS.LANGUAGE_DEFAULT);
  const [count, setCount] = React.useState(FORM_CONSTRAINTS.COUNT_DEFAULT);

  // Validation errors
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Debounced text for token estimation (500ms delay)
  const debouncedText = useDebounce(inputText, 500);
  const estimatedTokenCount = React.useMemo(() => estimateTokens(debouncedText), [debouncedText]);

  // Character count
  const charCount = inputText.length;
  const isTextTooShort = charCount < FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH;
  const isTextTooLong = charCount > FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH;

  /**
   * Validate a field and update errors
   */
  const validateField = React.useCallback((field: keyof GenerationFormData, value: unknown) => {
    const error = validateFormField(field, value);
    setErrors((prev) => {
      if (error) {
        return { ...prev, [field]: error };
      }
      const { [field]: _, ...rest } = prev;
      void _;
      return rest;
    });
    return error === null;
  }, []);

  /**
   * Handle text input change
   */
  const handleTextChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const value = e.target.value;
      setInputText(value);
      // Only validate if user has typed enough or is over limit
      if (
        value.length >= FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH ||
        value.length > FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH
      ) {
        validateField("inputText", value);
      } else {
        setErrors((prev) => {
          const { inputText: _, ...rest } = prev;
          void _;
          return rest;
        });
      }
    },
    [validateField]
  );

  /**
   * Handle language change
   */
  const handleLanguageChange = React.useCallback(
    (value: string) => {
      setLanguage(value);
      validateField("language", value);
    },
    [validateField]
  );

  /**
   * Handle count slider change
   */
  const handleCountChange = React.useCallback(
    (value: number[]) => {
      const newCount = value[0];
      setCount(newCount);
      validateField("count", newCount);
    },
    [validateField]
  );

  /**
   * Check if form is valid
   */
  const isFormValid = React.useMemo(() => {
    return (
      charCount >= FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH &&
      charCount <= FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH &&
      language.length > 0 &&
      count >= FORM_CONSTRAINTS.COUNT_MIN &&
      count <= FORM_CONSTRAINTS.COUNT_MAX &&
      Object.keys(errors).length === 0
    );
  }, [charCount, language, count, errors]);

  /**
   * Handle form submission
   */
  const handleSubmit = React.useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Final validation
      const isInputValid = validateField("inputText", inputText);
      const isLangValid = validateField("language", language);
      const isCountValid = validateField("count", count);

      if (!isInputValid || !isLangValid || !isCountValid) {
        return;
      }

      await onSubmit({
        inputText,
        language,
        count,
        selectedTagIds: [], // Tags can be added later
      });
    },
    [inputText, language, count, validateField, onSubmit]
  );

  const canSubmit = isFormValid && !isGenerating && !isDisabled;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Input text */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="input-text" className={cn(errors.inputText && "text-destructive")}>
            Source Text
          </Label>
          <span
            className={cn(
              "text-xs",
              isTextTooShort && "text-muted-foreground",
              isTextTooLong && "text-destructive",
              !isTextTooShort && !isTextTooLong && "text-muted-foreground"
            )}
          >
            {charCount.toLocaleString()} / {FORM_CONSTRAINTS.INPUT_TEXT_MAX_LENGTH.toLocaleString()} characters
          </span>
        </div>
        <Textarea
          id="input-text"
          data-testid="generate-source-text"
          value={inputText}
          onChange={handleTextChange}
          placeholder="Paste the text you want to create flashcards from... (minimum 100 characters)"
          className={cn(
            "min-h-[200px] resize-y",
            errors.inputText && "border-destructive focus-visible:ring-destructive"
          )}
          disabled={isGenerating || isDisabled}
          aria-invalid={!!errors.inputText}
          aria-describedby={errors.inputText ? "input-text-error" : "input-text-hint"}
        />
        {errors.inputText ? (
          <p id="input-text-error" className="text-xs text-destructive">
            {errors.inputText}
          </p>
        ) : (
          <p id="input-text-hint" className="text-xs text-muted-foreground">
            Paste your study material, notes, or any text you want to convert into flashcards.
            {isTextTooShort && ` (${FORM_CONSTRAINTS.INPUT_TEXT_MIN_LENGTH - charCount} more characters needed)`}
          </p>
        )}
      </div>

      {/* Language and Count row */}
      <div className="grid gap-6 sm:grid-cols-2">
        {/* Language selector */}
        <div className="space-y-2">
          <Label htmlFor="language">Language</Label>
          <Select value={language} onValueChange={handleLanguageChange} disabled={isGenerating || isDisabled}>
            <SelectTrigger id="language" data-testid="generate-language-select">
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <SelectItem key={lang.value} value={lang.value}>
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Language for the generated flashcards.</p>
        </div>

        {/* Card count slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="count">Number of Cards</Label>
            <span className="text-sm font-medium">{count}</span>
          </div>
          <Slider
            id="count"
            data-testid="generate-count-slider"
            value={[count]}
            onValueChange={handleCountChange}
            min={FORM_CONSTRAINTS.COUNT_MIN}
            max={FORM_CONSTRAINTS.COUNT_MAX}
            step={1}
            disabled={isGenerating || isDisabled}
            className="py-2"
            aria-label="Number of flashcards to generate"
          />
          <p className="text-xs text-muted-foreground">
            How many flashcards to generate ({FORM_CONSTRAINTS.COUNT_MIN}-{FORM_CONSTRAINTS.COUNT_MAX}).
          </p>
        </div>
      </div>

      {/* Token estimation */}
      {estimatedTokenCount > 0 && !isDisabled && (
        <div className="flex items-center justify-center gap-2 p-3 bg-muted/50 rounded-lg">
          <Zap className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            Estimated tokens:{" "}
            <span className="font-medium text-foreground">{estimatedTokenCount.toLocaleString()}</span>
          </span>
        </div>
      )}

      {/* Submit button */}
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={!canSubmit}
        aria-describedby="submit-hint"
        data-testid="generate-submit-button"
      >
        {isGenerating ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles className="mr-2 h-5 w-5" />
            Generate {count} Flashcard{count !== 1 ? "s" : ""}
          </>
        )}
      </Button>

      {/* Disabled hint */}
      {isDisabled && !isGenerating && (
        <p id="submit-hint" className="text-xs text-center text-destructive" role="alert">
          Generation is disabled. You may have exceeded your daily limits.
        </p>
      )}
    </form>
  );
}
