import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Difficulty } from '@/types/question';

export type BadgeVariant =
  | 'default'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'topic'
  | 'pattern'
  | 'success'
  | 'warning'
  | 'info'
  | 'danger';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  active?: boolean;
  icon?: React.ReactNode;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
  title?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:
    'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  easy: 'bg-[var(--easy-bg)] text-[var(--easy-text)] border-[var(--easy-border)]',
  medium:
    'bg-[var(--medium-bg)] text-[var(--medium-text)] border-[var(--medium-border)]',
  hard: 'bg-[var(--hard-bg)] text-[var(--hard-text)] border-[var(--hard-border)]',
  topic: 'bg-[var(--topic-bg)] text-[var(--topic-text)] border-[var(--topic-border)]',
  pattern:
    'bg-[var(--pattern-bg)] text-[var(--pattern-text)] border-[var(--pattern-border)]',
  success: 'bg-[var(--easy-bg)] text-[var(--easy-text)] border-[var(--easy-border)]',
  warning:
    'bg-[var(--medium-bg)] text-[var(--medium-text)] border-[var(--medium-border)]',
  info: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--pattern-border)]',
  danger: 'bg-[var(--hard-bg)] text-[var(--hard-text)] border-[var(--hard-border)]',
};

const dotColors: Record<BadgeVariant, string> = {
  default: 'bg-slate-400',
  easy: 'bg-emerald-500',
  medium: 'bg-amber-500',
  hard: 'bg-rose-500',
  topic: 'bg-slate-400',
  pattern: 'bg-indigo-400',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  info: 'bg-indigo-500',
  danger: 'bg-rose-500',
};

export function difficultyToBadgeVariant(difficulty: Difficulty): BadgeVariant {
  if (difficulty === 'Easy') return 'easy';
  if (difficulty === 'Medium') return 'medium';
  return 'hard';
}

export function Badge({
  children,
  variant = 'default',
  size = 'sm',
  dot = false,
  active = false,
  icon,
  onClick,
  onRemove,
  className,
  title,
}: BadgeProps) {
  const interactive = Boolean(onClick) && !onRemove;
  const Component = interactive ? 'button' : 'span';

  return (
    <Component
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 border font-medium rounded-md whitespace-nowrap transition-all duration-150',
        size === 'sm' ? 'px-2 py-0.5 text-[11px] leading-4' : 'px-2.5 py-1 text-xs leading-4',
        variantClasses[variant],
        interactive && 'cursor-pointer hover:brightness-110 active:scale-[0.98]',
        active && 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-canvas)]',
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotColors[variant])} />}
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      <span>{children}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label="Remove tag"
          className="ml-0.5 -mr-0.5 rounded hover:bg-black/15 dark:hover:bg-white/15 p-0.5 transition-colors cursor-pointer"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </Component>
  );
}
