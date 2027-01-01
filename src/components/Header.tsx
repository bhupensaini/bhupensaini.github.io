import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  Database,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sun,
} from 'lucide-react';
import type { ActiveView, SyncState } from '../types/question';
import { Button, Tabs } from './ui';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  totalCount: number;
  dueCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  gistConnected: boolean;
  syncState: SyncState;
  onOpenLcSync: () => void;
  onOpenGist: () => void;
  onOpenData: () => void;
  onOpenRandom: () => void;
  onAddNew: () => void;
}

export function Header({
  activeView,
  onChangeView,
  totalCount,
  dueCount,
  isDark,
  onToggleTheme,
  gistConnected,
  syncState,
  onOpenLcSync,
  onOpenGist,
  onOpenData,
  onOpenRandom,
  onAddNew,
}: HeaderProps) {
  const navValue = activeView === 'form' ? 'questions' : activeView;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onChangeView('questions')}
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            LT
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5">
              LeetTrack
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                {totalCount}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              Questions · Topics · Patterns
            </div>
          </div>
        </button>

        {/* Primary View Tabs */}
        <div className="order-3 w-full sm:order-2 sm:w-auto flex justify-center">
          <Tabs
            activeId={navValue}
            onChange={(id) => onChangeView(id as ActiveView)}
            items={[
              { id: 'questions', label: 'Questions', icon: <BookOpen className="w-3.5 h-3.5" /> },
              {
                id: 'review',
                label: 'Review',
                icon: <RotateCcw className="w-3.5 h-3.5" />,
                badge: dueCount > 0 ? dueCount : undefined,
              },
              { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>

        {/* Actions */}
        <div className="order-2 sm:order-3 flex items-center gap-1.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenLcSync}
            leftIcon={<RefreshCw className="w-3.5 h-3.5 text-amber-500" />}
            title="Sync solved questions from LeetCode account"
          >
            <span className="hidden md:inline">Sync LeetCode</span>
            <span className="md:hidden">Sync</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenRandom}
            leftIcon={<Shuffle className="w-3.5 h-3.5" />}
            title="Pick a random question to practice"
            className="hidden lg:inline-flex"
          >
            Random
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenGist}
            title={gistConnected ? 'GitHub Gist connected' : 'Connect GitHub Gist sync'}
            leftIcon={
              syncState === 'syncing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              ) : gistConnected ? (
                <Cloud className={`w-3.5 h-3.5 ${syncState === 'error' ? 'text-rose-500' : 'text-emerald-500'}`} />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-slate-400" />
              )
            }
          >
            <span className="hidden xl:inline">{gistConnected ? 'Synced' : 'Gist'}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenData}
            title="Import / Export JSON & CSV"
            leftIcon={<Database className="w-3.5 h-3.5" />}
          >
            <span className="hidden xl:inline">Data</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </Button>

          <Button variant="primary" size="sm" onClick={onAddNew} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            <span className="hidden sm:inline">Add Question</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
