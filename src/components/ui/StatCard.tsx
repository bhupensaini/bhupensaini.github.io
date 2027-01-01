import React from 'react';
import { cn } from '@/lib/utils';
import { Card } from './Card';

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  accentClassName?: string;
  onClick?: () => void;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  footer,
  accentClassName,
  onClick,
  className,
}: StatCardProps) {
  return (
    <Card
      padding="md"
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={cn('flex flex-col justify-between gap-2', className)}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
          <p
            className={cn(
              'text-2xl font-semibold tracking-tight text-[var(--text-primary)] mt-1 font-mono',
              accentClassName
            )}
          >
            {value}
          </p>
        </div>
        {icon && (
          <div className="h-8 w-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
            {icon}
          </div>
        )}
      </div>
      {subtitle && <div className="text-xs text-[var(--text-muted)]">{subtitle}</div>}
      {footer && <div className="pt-1">{footer}</div>}
    </Card>
  );
}
