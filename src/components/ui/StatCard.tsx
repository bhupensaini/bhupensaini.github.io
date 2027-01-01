import type { ReactNode } from 'react';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: ReactNode;
  accentClass?: string;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accentClass = 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
  onClick,
}: StatCardProps) {
  return (
    <Card
      padding="sm"
      hover={Boolean(onClick)}
      onClick={onClick}
      className={`flex items-center gap-3 ${onClick ? 'cursor-pointer' : ''}`}
    >
      {icon && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
          {label}
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</span>
          {subtext && <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{subtext}</span>}
        </div>
      </div>
    </Card>
  );
}
