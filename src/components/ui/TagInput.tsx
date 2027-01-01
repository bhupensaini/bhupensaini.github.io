import React, { useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge, type BadgeVariant } from './Badge';

export interface TagInputProps {
  label?: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  badgeVariant?: BadgeVariant;
  maxSuggestions?: number;
}

export function TagInput({
  label,
  hint,
  values,
  onChange,
  suggestions = [],
  placeholder = 'Add tag and press Enter...',
  badgeVariant = 'topic',
  maxSuggestions = 8,
}: TagInputProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedValues = useMemo(
    () => new Set(values.map((v) => v.toLowerCase())),
    [values]
  );

  const filteredSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return suggestions
      .filter((s) => !normalizedValues.has(s.toLowerCase()))
      .filter((s) => !q || s.toLowerCase().includes(q))
      .slice(0, maxSuggestions);
  }, [suggestions, normalizedValues, query, maxSuggestions]);

  const addTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (normalizedValues.has(cleaned.toLowerCase())) {
      setQuery('');
      return;
    }
    onChange([...values, cleaned]);
    setQuery('');
  };

  const removeTag = (tag: string) => {
    onChange(values.filter((v) => v !== tag));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (query.trim()) {
        addTag(query);
      } else if (filteredSuggestions[0]) {
        addTag(filteredSuggestions[0]);
      }
    } else if (e.key === 'Backspace' && !query && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        <div
          onClick={() => inputRef.current?.focus()}
          className={cn(
            'min-h-[38px] w-full rounded-lg bg-[var(--bg-canvas)] border px-2 py-1.5 flex flex-wrap items-center gap-1.5 cursor-text transition-colors',
            focused
              ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20'
              : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
          )}
        >
          {values.map((tag) => (
            <Badge
              key={tag}
              variant={badgeVariant}
              size="sm"
              onRemove={() => removeTag(tag)}
            >
              {tag}
            </Badge>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              window.setTimeout(() => setFocused(false), 140);
            }}
            onKeyDown={handleKeyDown}
            placeholder={values.length === 0 ? placeholder : 'Add more...'}
            className="flex-1 min-w-[120px] bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none px-1 py-0.5"
          />
        </div>

        {focused && (filteredSuggestions.length > 0 || query.trim()) && (
          <div className="absolute left-0 right-0 mt-1 z-30 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl p-1.5 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
            {query.trim() && !normalizedValues.has(query.trim().toLowerCase()) && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(query);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--pattern-border)] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add &ldquo;{query.trim()}&rdquo;
              </button>
            )}
            {filteredSuggestions.map((item) => (
              <button
                key={item}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(item);
                }}
                className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] cursor-pointer transition-colors"
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}
