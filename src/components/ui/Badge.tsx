import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export type BadgeVariant =
  | 'easy'
  | 'medium'
  | 'hard'
  | 'topic'
  | 'pattern'
  | 'company'
  | 'sheet'
  | 'solved'
  | 'attempted'
  | 'revisit'
  | 'due'
  | 'overdue'
  | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  onRemove?: () => void;
  active?: boolean;
  className?: string;
  title?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  easy: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  medium: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  hard: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
  topic: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  pattern: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
  company: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
  sheet: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
  solved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  attempted: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
  revisit: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  due: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  overdue: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  neutral: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
};

export function Badge({
  variant = 'neutral',
  children,
  icon,
  onClick,
  onRemove,
  active = false,
  className = '',
  title,
}: BadgeProps) {
  const interactive = Boolean(onClick);
  const base = `inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition-all ${VARIANT_CLASSES[variant]} ${
    interactive ? 'cursor-pointer hover:brightness-95 dark:hover:brightness-110' : ''
  } ${active ? 'ring-2 ring-indigo-500/50' : ''} ${className}`;

  if (onClick && !onRemove) {
    return (
      <button type="button" onClick={onClick} title={title} className={base}>
        {icon}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <span title={title} className={base} onClick={onClick}>
      {icon}
      <span>{children}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label="Remove tag"
          className="ml-0.5 hover:opacity-70 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}

export function difficultyToBadgeVariant(difficulty: string): BadgeVariant {
  if (difficulty === 'Easy') return 'easy';
  if (difficulty === 'Hard') return 'hard';
  return 'medium';
}

export function statusToBadgeVariant(status: string): BadgeVariant {
  if (status === 'Solved') return 'solved';
  if (status === 'To Revisit') return 'revisit';
  return 'attempted';
}
