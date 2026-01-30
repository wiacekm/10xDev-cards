/**
 * MarkdownEditor - Reusable Markdown editor with edit/preview toggle
 *
 * Supports live preview with debounce and character counting.
 */

import { useState, useCallback, useMemo, useId } from 'react';
import { Eye, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { MarkdownEditorProps, MarkdownEditorMode } from './types';
import { FLASHCARD_DETAIL_CONFIG } from './types';

/**
 * Simple Markdown renderer
 * For MVP, we render basic formatting. In production, use react-markdown.
 */
function renderMarkdown(content: string): string {
  // Basic escaping for safety
  let html = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Bold: **text** or __text__
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Italic: *text* or _text_
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');

  // Code: `code`
  html = html.replace(/`(.*?)`/g, '<code class="bg-muted px-1 rounded text-sm">$1</code>');

  // Line breaks
  html = html.replace(/\n/g, '<br />');

  return html;
}

/**
 * MarkdownEditor component with edit/preview toggle
 */
export function MarkdownEditor({
  label,
  value,
  onChange,
  error,
  placeholder,
  ariaLabel,
  maxLength = FLASHCARD_DETAIL_CONFIG.MAX_CONTENT_LENGTH,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<MarkdownEditorMode>('edit');
  const inputId = useId();
  const errorId = useId();

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === 'edit' ? 'preview' : 'edit'));
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
    },
    [onChange]
  );

  const characterCount = value.length;
  const isOverLimit = characterCount > maxLength;

  const renderedContent = useMemo(() => {
    if (mode === 'preview' && value) {
      return renderMarkdown(value);
    }
    return '';
  }, [mode, value]);

  return (
    <div className="space-y-2">
      {/* Header with label and toggle */}
      <div className="flex items-center justify-between">
        <Label htmlFor={inputId} className="text-sm font-medium">
          {label}
        </Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleMode}
          className="h-8 px-2 text-xs"
          aria-label={mode === 'edit' ? 'Przełącz na podgląd' : 'Przełącz na edycję'}
        >
          {mode === 'edit' ? (
            <>
              <Eye className="h-3.5 w-3.5 mr-1" />
              Podgląd
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5 mr-1" />
              Edytuj
            </>
          )}
        </Button>
      </div>

      {/* Editor or Preview */}
      {mode === 'edit' ? (
        <Textarea
          id={inputId}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'min-h-[120px] resize-y',
            error && 'border-destructive focus-visible:ring-destructive/50'
          )}
        />
      ) : (
        <div
          className="min-h-[120px] p-3 rounded-md border bg-muted/30 prose prose-sm max-w-none"
          aria-label={`Podgląd: ${ariaLabel}`}
        >
          {value ? (
            <div dangerouslySetInnerHTML={{ __html: renderedContent }} />
          ) : (
            <span className="text-muted-foreground italic">Brak treści do wyświetlenia</span>
          )}
        </div>
      )}

      {/* Footer with character count and error */}
      <div className="flex items-center justify-between text-xs">
        {error ? (
          <span id={errorId} className="text-destructive" role="alert">
            {error}
          </span>
        ) : (
          <span />
        )}
        <span
          className={cn(
            'text-muted-foreground',
            isOverLimit && 'text-destructive font-medium'
          )}
        >
          {characterCount}/{maxLength}
        </span>
      </div>
    </div>
  );
}
