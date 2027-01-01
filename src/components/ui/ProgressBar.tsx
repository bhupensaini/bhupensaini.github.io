interface ProgressBarProps {
  label?: string;
  value: number;
  max: number;
  colorClass?: string;
  rightText?: string;
  onClick?: () => void;
}

export function ProgressBar({
  label,
  value,
  max,
  colorClass = 'bg-indigo-500',
  rightText,
  onClick,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      onClick={onClick}
      className={`space-y-1.5 ${onClick ? 'cursor-pointer group' : ''}`}
    >
      {(label || rightText) && (
        <div className="flex items-center justify-between text-xs">
          <span className={`font-medium text-slate-700 dark:text-slate-200 ${onClick ? 'group-hover:text-indigo-500 transition-colors' : ''}`}>
            {label}
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">{rightText ?? `${value} (${pct}%)`}</span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
