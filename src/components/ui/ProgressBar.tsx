import { cn } from '@/lib/utils';

export type ProgressVariant = 'accent' | 'easy' | 'medium' | 'hard' | 'neutral';

export interface ProgressBarProps {
  value: number;
  max: number;
  variant?: ProgressVariant;
  label?: string;
  showCount?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const barColors: Record<ProgressVariant, string> = {
  accent: 'bg-[var(--accent)]',
  easy: 'bg-emerald-500',
  medium: 'bg-amber-500',
  hard: 'bg-rose-500',
  neutral: 'bg-slate-500',
};

export function ProgressBar({
  value,
  max,
  variant = 'accent',
  label,
  showCount = false,
  size = 'sm',
  className,
}: ProgressBarProps) {
  const safeMax = Math.max(max, 1);
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className={cn('w-full', className)}>
      {(label || showCount) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[var(--text-secondary)] font-medium">{label}</span>
          {showCount && (
            <span className="font-mono text-[var(--text-muted)]">
              {value}
              {max > 0 ? ` / ${max}` : ''}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          'w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden',
          size === 'sm' ? 'h-1.5' : 'h-2.5'
        )}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColors[variant])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export interface StackedProgressSegment {
  value: number;
  colorClass: string;
  label: string;
}

export function StackedProgressBar({
  segments,
  total,
  className,
}: {
  segments: StackedProgressSegment[];
  total: number;
  className?: string;
}) {
  const safeTotal = Math.max(total, 1);

  return (
    <div
      className={cn(
        'w-full h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex gap-[1px]',
        className
      )}
    >
      {segments.map((seg) => {
        if (seg.value <= 0) return null;
        const pct = (seg.value / safeTotal) * 100;
        return (
          <div
            key={seg.label}
            title={`${seg.label}: ${seg.value}`}
            className={cn('h-full transition-all duration-300', seg.colorClass)}
            style={{ width: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}
