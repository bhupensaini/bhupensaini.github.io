import type { ReactNode } from 'react';
import { Card } from './Card';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card padding="lg" className="text-center py-14">
      <div className="w-12 h-12 rounded-2xl bg-indigo-500/12 text-indigo-500 mx-auto mb-3 flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">{description}</p>
      {action && <div className="flex items-center justify-center gap-2 flex-wrap">{action}</div>}
    </Card>
  );
}
