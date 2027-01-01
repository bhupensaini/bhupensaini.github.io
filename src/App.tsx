import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Plus,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  StackedProgressBar,
  ToastContainer,
} from '@/components/ui';
import { Navbar } from '@/components/layout/Navbar';
import { FilterBar, type ViewMode } from '@/components/questions/FilterBar';
import { QuestionTable } from '@/components/questions/QuestionTable';
import { QuestionCardGrid } from '@/components/questions/QuestionCardGrid';
import { QuestionFormModal } from '@/components/questions/QuestionFormModal';
import { QuestionDetailDrawer } from '@/components/questions/QuestionDetailDrawer';
import { TaxonomyView } from '@/components/taxonomy/TaxonomyView';
import { FlashcardView } from '@/components/flashcards/FlashcardView';
import { SyncView } from '@/components/sync/SyncView';
import { mergeSyncedQuestions } from '@/services/leetcodeSync';
import {
  loadProfile,
  loadQuestions,
  loadTheme,
  saveProfile,
  saveQuestions,
  saveTheme,
  type ThemeMode,
} from '@/services/storage';
import type {
  AppView,
  FilterState,
  LeetCodeUserProfile,
  Question,
  QuestionFormData,
  QuestionStatus,
  ToastMessage,
  ToastType,
} from '@/types/question';

const INITIAL_FILTERS: FilterState = {
  search: '',
  difficulties: [],
  statuses: [],
  topics: [],
  patterns: [],
  starredOnly: false,
  sortBy: 'recent',
  sortDir: 'desc',
};

const DIFFICULTY_RANK = { Easy: 1, Medium: 2, Hard: 3 };
const STATUS_CYCLE: Record<QuestionStatus, QuestionStatus> = {
  Solved: 'Needs Revision',
  'Needs Revision': 'Attempted',
  Attempted: 'Solved',
};

export function App() {
  const [questions, setQuestions] = useState<Question[]>(loadQuestions);
  const [profile, setProfile] = useState<LeetCodeUserProfile | null>(loadProfile);
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);

  const [activeView, setActiveView] = useState<AppView>('questions');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Question | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastType, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    saveQuestions(questions);
  }, [questions]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const selectedQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) ?? null,
    [questions, selectedQuestionId]
  );

  // Aggregate counts
  const stats = useMemo(() => {
    const easy = questions.filter((q) => q.difficulty === 'Easy').length;
    const medium = questions.filter((q) => q.difficulty === 'Medium').length;
    const hard = questions.filter((q) => q.difficulty === 'Hard').length;
    const needsRevision = questions.filter((q) => q.status === 'Needs Revision').length;
    const patternSet = new Set<string>();
    const topicSet = new Set<string>();
    for (const q of questions) {
      q.patterns.forEach((p) => patternSet.add(p));
      q.topics.forEach((t) => topicSet.add(t));
    }
    return {
      total: questions.length,
      easy,
      medium,
      hard,
      needsRevision,
      uniquePatterns: patternSet.size,
      uniqueTopics: topicSet.size,
    };
  }, [questions]);

  const availableTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      for (const t of q.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [questions]);

  const availablePatterns = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      for (const p of q.patterns) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const list = questions.filter((item) => {
      if (filters.difficulties.length > 0 && !filters.difficulties.includes(item.difficulty)) {
        return false;
      }
      if (filters.statuses.length > 0 && !filters.statuses.includes(item.status)) {
        return false;
      }
      if (filters.starredOnly && !item.starred) {
        return false;
      }
      if (
        filters.topics.length > 0 &&
        !filters.topics.every((t) => item.topics.includes(t))
      ) {
        return false;
      }
      if (
        filters.patterns.length > 0 &&
        !filters.patterns.every((p) => item.patterns.includes(p))
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.frontendId?.toString() ?? '',
          item.title,
          item.slug,
          item.notes ?? '',
          ...item.topics,
          ...item.patterns,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = filters.sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'frontendId':
          return ((a.frontendId ?? 999999) - (b.frontendId ?? 999999)) * dir;
        case 'difficulty':
          return (DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]) * dir;
        case 'title':
          return a.title.localeCompare(b.title) * dir;
        case 'confidence':
          return (a.confidence - b.confidence) * dir;
        case 'recent':
        default:
          return (new Date(a.solvedAt).getTime() - new Date(b.solvedAt).getTime()) * dir;
      }
    });
  }, [questions, filters]);

  const handleSaveQuestion = (data: QuestionFormData, existingId?: string) => {
    const solvedIso = data.solvedAt
      ? new Date(`${data.solvedAt}T12:00:00`).toISOString()
      : new Date().toISOString();

    if (existingId) {
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === existingId
            ? {
                ...q,
                frontendId: data.frontendId,
                title: data.title,
                slug: data.slug,
                url: data.url,
                difficulty: data.difficulty,
                status: data.status,
                topics: data.topics,
                patterns: data.patterns,
                timeComplexity: data.timeComplexity || undefined,
                spaceComplexity: data.spaceComplexity || undefined,
                language: data.language || undefined,
                notes: data.notes || undefined,
                code: data.code || undefined,
                confidence: data.confidence,
                solvedAt: solvedIso,
                starred: data.starred,
              }
            : q
        )
      );
      notify('success', 'Question updated', data.title);
    } else {
      const next: Question = {
        id: `manual-${data.slug}-${Date.now()}`,
        frontendId: data.frontendId,
        title: data.title,
        slug: data.slug,
        url: data.url,
        difficulty: data.difficulty,
        status: data.status,
        topics: data.topics,
        patterns: data.patterns,
        timeComplexity: data.timeComplexity || undefined,
        spaceComplexity: data.spaceComplexity || undefined,
        language: data.language || undefined,
        notes: data.notes || undefined,
        code: data.code || undefined,
        confidence: data.confidence,
        solvedAt: solvedIso,
        source: 'manual',
        starred: data.starred,
      };
      setQuestions((prev) => [next, ...prev]);
      notify('success', 'Question added', data.title);
    }
  };

  const handleUpdateQuestion = (id: string, patch: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const handleToggleStar = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, starred: !q.starred } : q))
    );
  };

  const handleCycleStatus = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: STATUS_CYCLE[q.status] } : q))
    );
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    setQuestions((prev) => prev.filter((q) => q.id !== pendingDelete.id));
    if (selectedQuestionId === pendingDelete.id) {
      setSelectedQuestionId(null);
    }
    notify('info', 'Question deleted', pendingDelete.title);
    setPendingDelete(null);
  };

  const handleJumpToTopic = (topic: string) => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      sortBy: prev.sortBy,
      sortDir: prev.sortDir,
      topics: [topic],
    }));
    setActiveView('questions');
  };

  const handleJumpToPattern = (pattern: string) => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      sortBy: prev.sortBy,
      sortDir: prev.sortDir,
      patterns: [pattern],
    }));
    setActiveView('questions');
  };

  const handleSyncComplete = (nextProfile: LeetCodeUserProfile, synced: Question[]) => {
    const result = mergeSyncedQuestions(questions, synced);
    setProfile(nextProfile);
    setQuestions(result.merged);
    return { added: result.added, updated: result.updated };
  };

  const handleBulkAdd = (items: Question[]) => {
    const result = mergeSyncedQuestions(questions, items);
    setQuestions(result.merged);
    return { added: result.added, updated: result.updated };
  };

  const handleClearAll = () => {
    setQuestions([]);
    setSelectedQuestionId(null);
    notify('info', 'Library cleared', 'All local questions have been removed.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        activeView={activeView}
        onChangeView={setActiveView}
        totalQuestions={questions.length}
        profile={profile}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onAddQuestion={() => {
          setEditingQuestion(null);
          setFormOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
        {activeView === 'questions' && (
          <div key="questions" className="view-enter space-y-4">
            {/* Compact summary strip */}
            <Card padding="sm" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="flex items-center gap-2 shrink-0">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="font-mono text-lg font-semibold text-[var(--text-primary)]">
                    {stats.total}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">tracked</span>
                </div>
                <div className="hidden sm:block flex-1 max-w-xs">
                  <StackedProgressBar
                    total={Math.max(stats.total, 1)}
                    segments={[
                      { value: stats.easy, colorClass: 'bg-emerald-500', label: 'Easy' },
                      { value: stats.medium, colorClass: 'bg-amber-500', label: 'Medium' },
                      { value: stats.hard, colorClass: 'bg-rose-500', label: 'Hard' },
                    ]}
                  />
                </div>
                <div className="flex items-center gap-2.5 font-mono text-xs font-medium shrink-0">
                  <span className="text-emerald-500">{stats.easy}E</span>
                  <span className="text-amber-500">{stats.medium}M</span>
                  <span className="text-rose-500">{stats.hard}H</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      statuses: prev.statuses.includes('Needs Revision')
                        ? prev.statuses.filter((s) => s !== 'Needs Revision')
                        : ['Needs Revision'],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-amber-500/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3 text-amber-500" />
                  <span className="font-mono font-semibold text-amber-500">{stats.needsRevision}</span>
                  <span>revision</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('taxonomy')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Layers className="h-3 w-3 text-[var(--accent-text)]" />
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {stats.uniquePatterns}
                  </span>
                  <span>patterns</span>
                  <span className="text-[var(--text-muted)]">&middot;</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {stats.uniqueTopics}
                  </span>
                  <span>topics</span>
                </button>
              </div>
            </Card>

            <FilterBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              availableTopics={availableTopics}
              availablePatterns={availablePatterns}
              filteredCount={filteredQuestions.length}
              totalCount={questions.length}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
            />

            {filteredQuestions.length === 0 ? (
              <EmptyState
                icon={<SearchX className="h-5 w-5" />}
                title={questions.length === 0 ? 'No questions yet' : 'No matching questions'}
                description={
                  questions.length === 0
                    ? 'Add your first solved LeetCode problem manually or sync your public LeetCode account to import recent accepted submissions.'
                    : 'Try clearing some difficulty, topic, pattern, or search filters to see more results.'
                }
                action={
                  questions.length === 0 ? (
                    <>
                      <Button
                        variant="primary"
                        leftIcon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditingQuestion(null);
                          setFormOpen(true);
                        }}
                      >
                        Add Question
                      </Button>
                      <Button
                        variant="secondary"
                        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                        onClick={() => setActiveView('sync')}
                      >
                        Sync Account
                      </Button>
                    </>
                  ) : (
                    <Button variant="secondary" onClick={() => setFilters(INITIAL_FILTERS)}>
                      Clear Filters
                    </Button>
                  )
                }
              />
            ) : viewMode === 'table' ? (
              <QuestionTable
                questions={filteredQuestions}
                onSelect={(q) => setSelectedQuestionId(q.id)}
                onEdit={(q) => {
                  setEditingQuestion(q);
                  setFormOpen(true);
                }}
                onDelete={(q) => setPendingDelete(q)}
                onToggleStar={handleToggleStar}
                onCycleStatus={handleCycleStatus}
                onClickTopic={(topic) =>
                  setFilters((prev) => ({
                    ...prev,
                    topics: prev.topics.includes(topic)
                      ? prev.topics
                      : [...prev.topics, topic],
                  }))
                }
                onClickPattern={(pattern) =>
                  setFilters((prev) => ({
                    ...prev,
                    patterns: prev.patterns.includes(pattern)
                      ? prev.patterns
                      : [...prev.patterns, pattern],
                  }))
                }
              />
            ) : (
              <QuestionCardGrid
                questions={filteredQuestions}
                onSelect={(q) => setSelectedQuestionId(q.id)}
                onEdit={(q) => {
                  setEditingQuestion(q);
                  setFormOpen(true);
                }}
                onDelete={(q) => setPendingDelete(q)}
                onToggleStar={handleToggleStar}
                onClickTopic={(topic) =>
                  setFilters((prev) => ({
                    ...prev,
                    topics: prev.topics.includes(topic)
                      ? prev.topics
                      : [...prev.topics, topic],
                  }))
                }
                onClickPattern={(pattern) =>
                  setFilters((prev) => ({
                    ...prev,
                    patterns: prev.patterns.includes(pattern)
                      ? prev.patterns
                      : [...prev.patterns, pattern],
                  }))
                }
              />
            )}
          </div>
        )}

        {activeView === 'taxonomy' && (
          <div key="taxonomy" className="view-enter">
            <TaxonomyView
              questions={questions}
              onFilterByPattern={handleJumpToPattern}
              onFilterByTopic={handleJumpToTopic}
            />
          </div>
        )}

        {activeView === 'flashcards' && (
          <div key="flashcards" className="view-enter">
            <FlashcardView
              questions={questions}
              onUpdateQuestion={handleUpdateQuestion}
              onGoToSync={() => setActiveView('sync')}
            />
          </div>
        )}

        {activeView === 'sync' && (
          <div key="sync" className="view-enter">
            <SyncView
              questions={questions}
              profile={profile}
              onSyncComplete={handleSyncComplete}
              onBulkAddQuestions={handleBulkAdd}
              onRequestClearAll={() => setConfirmClearAll(true)}
              onNotify={notify}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-4 px-4 sm:px-6 text-center text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>LeetTrack &middot; Built with React, TypeScript &amp; Tailwind CSS</span>
          <div className="flex items-center gap-2">
            <Badge variant="default">LocalStorage Persistence</Badge>
            {profile && <Badge variant="success">@{profile.username}</Badge>}
          </div>
        </div>
      </footer>

      <QuestionFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingQuestion(null);
        }}
        editingQuestion={editingQuestion}
        onSave={handleSaveQuestion}
        existingTopics={availableTopics.map((t) => t.name)}
        existingPatterns={availablePatterns.map((p) => p.name)}
      />

      <QuestionDetailDrawer
        question={selectedQuestion}
        onClose={() => setSelectedQuestionId(null)}
        onEdit={(q) => {
          setEditingQuestion(q);
          setFormOpen(true);
        }}
        onDelete={(q) => setPendingDelete(q)}
        onUpdate={handleUpdateQuestion}
        onFilterByTopic={handleJumpToTopic}
        onFilterByPattern={handleJumpToPattern}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete question?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}" from your local library? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={confirmClearAll}
        onClose={() => setConfirmClearAll(false)}
        onConfirm={handleClearAll}
        title="Clear all questions?"
        description="This permanently removes all questions currently stored in your browser. Consider exporting a JSON backup first."
        confirmLabel="Clear All"
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
