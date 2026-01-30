/**
 * SearchBar - Search input with debounce, clear button, and loading indicator
 *
 * Features:
 * - 500ms debounce for search input
 * - Clear button when text is present
 * - Loading spinner during fetch
 * - Max 500 characters validation
 * - Enter key for immediate search
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { SearchBarProps } from './types';
import { MAX_SEARCH_LENGTH, SEARCH_DEBOUNCE_MS } from './types';

/**
 * Custom hook for debouncing a value
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function SearchBar({
  value,
  onChange,
  isLoading,
  placeholder = 'Szukaj fiszek...',
}: SearchBarProps) {
  // Local state for immediate input feedback
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync local state with external value
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Debounce local value
  const debouncedValue = useDebounce(localValue, SEARCH_DEBOUNCE_MS);

  // Trigger onChange when debounced value changes
  useEffect(() => {
    if (debouncedValue !== value) {
      onChange(debouncedValue);
    }
  }, [debouncedValue, onChange, value]);

  /**
   * Handle input change with max length validation
   */
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value.slice(0, MAX_SEARCH_LENGTH);
    setLocalValue(newValue);
  }, []);

  /**
   * Handle clear button click
   */
  const handleClear = useCallback(() => {
    setLocalValue('');
    onChange('');
    inputRef.current?.focus();
  }, [onChange]);

  /**
   * Handle Enter key for immediate search
   */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onChange(localValue);
      }
    },
    [localValue, onChange]
  );

  const showClearButton = localValue.length > 0;

  return (
    <div className="relative">
      {/* Search icon */}
      <Search
        className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
        aria-hidden="true"
      />

      {/* Input field */}
      <Input
        ref={inputRef}
        type="search"
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="pl-10 pr-20"
        aria-label="Wyszukaj fiszki"
        maxLength={MAX_SEARCH_LENGTH}
      />

      {/* Right side: Clear button and/or Loading spinner */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
        {isLoading && (
          <Loader2
            className="h-4 w-4 animate-spin text-muted-foreground"
            aria-label="Wyszukiwanie..."
          />
        )}
        {showClearButton && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="h-6 w-6 p-0 hover:bg-muted"
            aria-label="Wyczyść wyszukiwanie"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
