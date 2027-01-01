import { Brain, Code2, Layers, ListChecks, Moon, Plus, RefreshCw, Sun } from 'lucide-react';
import { Button, Tabs, type TabOption } from '@/components/ui';
import type { AppView, LeetCodeUserProfile } from '@/types/question';
import type { ThemeMode } from '@/services/storage';

interface NavbarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  totalQuestions: number;
  profile: LeetCodeUserProfile | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddQuestion: () => void;
}

export function Navbar({
  activeView,
  onChangeView,
  totalQuestions,
  profile,
  theme,
  onToggleTheme,
  onAddQuestion,
}: NavbarProps) {
  const navTabs: TabOption<AppView>[] = [
    {
      value: 'questions',
      label: 'Questions',
      icon: <ListChecks className="h-3.5 w-3.5" />,
      badge: totalQuestions,
    },
    {
      value: 'taxonomy',
      label: 'Patterns & Topics',
      icon: <Layers className="h-3.5 w-3.5" />,
    },
    {
      value: 'flashcards',
      label: 'Flashcards',
      icon: <Brain className="h-3.5 w-3.5" />,
    },
    {
      value: 'sync',
      label: profile ? `@${profile.username}` : '@bhupensaini',
      icon: <RefreshCw className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-5 min-w-0">
          <button
            type="button"
            onClick={() => onChangeView('questions')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
          >
            <div className="h-8 w-8 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center shadow-sm group-hover:brightness-110 transition">
              <Code2 className="h-4 w-4" />
            </div>
            <div className="text-left leading-none">
              <div className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                LeetTrack
              </div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5 hidden sm:block">
                Questions &middot; Topics &middot; Patterns
              </div>
            </div>
          </button>

          <div className="hidden md:block">
            <Tabs options={navTabs} value={activeView} onChange={onChangeView} size="sm" />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => onChangeView('sync')}
            className="hidden sm:inline-flex"
          >
            Sync
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={onAddQuestion}
          >
            Add Question
          </Button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden px-4 pb-2.5 overflow-x-auto">
        <Tabs options={navTabs} value={activeView} onChange={onChangeView} size="sm" />
      </div>
    </header>
  );
}
