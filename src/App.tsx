import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Flame, Plus, RefreshCw, Target } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { DataModal } from './components/DataModal';
import { GistSyncModal } from './components/GistSyncModal';
import { Header } from './components/Header';
import { LeetCodeSyncModal } from './components/LeetCodeSyncModal';
import { QuestionCard } from './components/QuestionCard';
import { QuestionDetailModal } from './components/QuestionDetailModal';
import { QuestionFilters } from './components/QuestionFilters';
import { QuestionFormView } from './components/QuestionFormView';
import { RandomSpotlightModal } from './components/RandomSpotlightModal';
import { ReviewView } from './components/ReviewView';
import { Button, ConfirmModal, EmptyState, StatCard, ToastProvider, useToast } from './components/ui';
import { DIFFICULTY_RANK, STATUSES } from './constants/presets';
import { useTheme } from './hooks/useTheme';
import { fetchGistQuestions, isGistConnected, mergeQuestions, pushGistQuestions } from './services/gistApi';
import {
  loadCachedProfile,
  loadGistConfig,
  loadLocalQuestions,
  saveCachedProfile,
  saveGistConfig,
  saveLocalQuestions,
} from './services/storage';
import type {
  ActiveView,
  Difficulty,
  FilterState,
  GistConfig,
  LeetCodeProfileStats,
  LeetCodeSyncResult,
  Question,
  ReviewRating,
  SyncState,
} from './types/question';
import { applySm2Rating, getReviewStatus, isQuestionDue } from './utils/sm2';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  difficulty: 'All',
  status: 'All',
  topic: 'All',
  pattern: 'All',
  company: 'All',
  sheet: 'All',
  dueOnly: false,
  sortBy: 'updated_desc',
};

function LeetTrackApp() {
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [questions, setQuestions] = useState<Question[]>(() => loadLocalQuestions());
  const [gistConfig, setGistConfig] = useState<GistConfig>(() => loadGistConfig());
  const [profile, setProfile] = useState<LeetCodeProfileStats | null>(() => loadCachedProfile());
  const [syncState, setSyncState] = useState<SyncState>('idle');

  const [activeView, setActiveView] = useState<ActiveView>('questions');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [viewingQuestion, setViewingQuestion] = useState<Question | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);

  const [lcSyncOpen, setLcSyncOpen] = useState(false);
  const [gistOpen, setGistOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [randomOpen, setRandomOpen] = useState(false);

  // Persist to localStorage automatically
  useEffect(() => {
    saveLocalQuestions(questions);
  }, [questions]);

  const pushToGistIfConnected = useCallback(
    async (nextQuestions: Question[], cfg: GistConfig = gistConfig) => {
      if (!isGistConnected(cfg)) return;
      setSyncState('syncing');
      try {
        await pushGistQuestions(cfg, nextQuestions);
        const updatedCfg = { ...cfg, lastSynced: new Date().toISOString() };
        setGistConfig(updatedCfg);
        saveGistConfig(updatedCfg);
        setSyncState('synced');
      } catch {
        setSyncState('error');
        showToast('Saved locally, but GitHub Gist sync failed.', 'error');
      }
    },
    [gistConfig, showToast],
  );

  const pullAndMergeGist = useCallback(
    async (cfg: GistConfig) => {
      if (!isGistConnected(cfg)) return;
      setSyncState('syncing');
      try {
        const remote = await fetchGistQuestions(cfg);
        const merged = mergeQuestions(questions, remote);
        setQuestions(merged);
        await pushGistQuestions(cfg, merged);
        const nextCfg = { ...cfg, lastSynced: new Date().toISOString() };
        setGistConfig(nextCfg);
        saveGistConfig(nextCfg);
        setSyncState('synced');
        showToast(`Synced with GitHub Gist (${merged.length} questions)`);
      } catch (err) {
        setSyncState('error');
        showToast(err instanceof Error ? err.message : 'GitHub Gist sync failed', 'error');
      }
    },
    [questions, showToast],
  );

  // Initial background pull if Gist is connected
  useEffect(() => {
    if (!isGistConnected(gistConfig)) return;
    let cancelled = false;
    (async () => {
      setSyncState('syncing');
      try {
        const remote = await fetchGistQuestions(gistConfig);
        if (cancelled) return;
        setQuestions((prev) => {
          const merged = mergeQuestions(prev, remote);
          saveLocalQuestions(merged);
          return merged;
        });
        setSyncState('synced');
      } catch {
        if (!cancelled) setSyncState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commitQuestions = useCallback(
    (next: Question[], toastMsg?: string) => {
      setQuestions(next);
      if (toastMsg) showToast(toastMsg);
      void pushToGistIfConnected(next);
    },
    [pushToGistIfConnected, showToast],
  );

  // Derived tag catalogs
  const { allTopics, allPatterns, allCompanies, allSheets, dueCount, easyCount, mediumCount, hardCount, solvedCount } =
    useMemo(() => {
      const topics = new Set<string>();
      const patterns = new Set<string>();
      const companies = new Set<string>();
      const sheets = new Set<string>();
      let due = 0;
      let easy = 0;
      let medium = 0;
      let hard = 0;
      let solved = 0;

      for (const q of questions) {
        q.topics.forEach((t) => topics.add(t));
        q.patterns.forEach((p) => patterns.add(p));
        q.companies.forEach((c) => companies.add(c));
        q.sheets.forEach((s) => sheets.add(s));
        if (isQuestionDue(q)) due++;
        if (q.difficulty === 'Easy') easy++;
        else if (q.difficulty === 'Medium') medium++;
        else hard++;
        if (q.status === 'Solved') solved++;
      }

      const sortAlpha = (s: Set<string>) => Array.from(s).sort((a, b) => a.localeCompare(b));
      return {
        allTopics: sortAlpha(topics),
        allPatterns: sortAlpha(patterns),
        allCompanies: sortAlpha(companies),
        allSheets: sortAlpha(sheets),
        dueCount: due,
        easyCount: easy,
        mediumCount: medium,
        hardCount: hard,
        solvedCount: solved,
      };
    }, [questions]);

  // Filtered & sorted list
  const filteredQuestions = useMemo(() => {
    const qLower = filters.search.trim().toLowerCase();

    const list = questions.filter((item) => {
      if (filters.difficulty !== 'All' && item.difficulty !== filters.difficulty) return false;
      if (filters.status !== 'All' && item.status !== filters.status) return false;
      if (filters.topic !== 'All' && !item.topics.includes(filters.topic)) return false;
      if (filters.pattern !== 'All' && !item.patterns.includes(filters.pattern)) return false;
      if (filters.company !== 'All' && !item.companies.includes(filters.company)) return false;
      if (filters.sheet !== 'All' && !item.sheets.includes(filters.sheet)) return false;
      if (filters.dueOnly && !isQuestionDue(item)) return false;

      if (qLower) {
        const haystack = [
          item.number ? `#${item.number} ${item.number}` : '',
          item.title,
          item.difficulty,
          ...item.topics,
          ...item.patterns,
          ...item.companies,
          ...item.sheets,
          item.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (filters.sortBy) {
        case 'created_desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'number_asc':
          return (a.number ?? 999999) - (b.number ?? 999999);
        case 'difficulty_asc':
          return DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
        case 'difficulty_desc':
          return DIFFICULTY_RANK[b.difficulty] - DIFFICULTY_RANK[a.difficulty];
        case 'title_asc':
          return a.title.localeCompare(b.title);
        case 'review_due':
          return getReviewStatus(a).daysDiff - getReviewStatus(b).daysDiff;
        case 'updated_desc':
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return list;
  }, [questions, filters]);

  const handleSaveQuestion = (record: Question) => {
    const exists = questions.some((q) => q.id === record.id);
    const next = exists ? questions.map((q) => (q.id === record.id ? record : q)) : [record, ...questions];
    commitQuestions(next, exists ? 'Question updated!' : 'Question added!');
    setEditingQuestion(null);
    setActiveView('questions');
  };

  const handleDeleteQuestion = (target: Question) => {
    const next = questions.filter((q) => q.id !== target.id);
    commitQuestions(next, `Deleted "${target.title}"`);
  };

  const handleCycleStatus = (target: Question) => {
    const idx = STATUSES.indexOf(target.status);
    const nextStatus = STATUSES[(idx + 1) % STATUSES.length];
    const next = questions.map((q) =>
      q.id === target.id ? { ...q, status: nextStatus, updatedAt: new Date().toISOString() } : q,
    );
    commitQuestions(next, `Status → ${nextStatus}`);
  };

  const handleRateReview = (target: Question, rating: ReviewRating) => {
    const updated = applySm2Rating(target, rating);
    const next = questions.map((q) => (q.id === target.id ? updated : q));
    commitQuestions(next, `Scheduled next review in ${updated.intervalDays}d`);
    if (viewingQuestion?.id === target.id) {
      setViewingQuestion(updated);
    }
  };

  const handleSyncedQuestions = (next: Question[], res: LeetCodeSyncResult) => {
    if (res.profile) {
      setProfile(res.profile);
      saveCachedProfile(res.profile);
    }
    if (res.added > 0 || res.updated > 0) {
      commitQuestions(next, `Synced: +${res.added} new, ${res.updated} updated`);
    } else {
      showToast('Already up to date with LeetCode!', 'info');
    }
  };

  const handleImportQuestions = (items: Question[], mode: 'merge' | 'replace' = 'merge') => {
    const next = mode === 'replace' ? items : mergeQuestions(questions, items);
    commitQuestions(next, `Imported ${items.length} question(s) (${next.length} total)`);
  };

  const updateFilter = (patch: Partial<FilterState>) => setFilters((prev) => ({ ...prev, ...patch }));

  const jumpToFilter = (patch: { difficulty?: Difficulty; topic?: string; pattern?: string }) => {
    setFilters({
      ...DEFAULT_FILTERS,
      difficulty: patch.difficulty ?? 'All',
      topic: patch.topic ?? 'All',
      pattern: patch.pattern ?? 'All',
    });
    setActiveView('questions');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        activeView={activeView}
        onChangeView={(view) => {
          setEditingQuestion(null);
          setActiveView(view);
        }}
        totalCount={questions.length}
        dueCount={dueCount}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        gistConnected={isGistConnected(gistConfig)}
        syncState={syncState}
        onOpenLcSync={() => setLcSyncOpen(true)}
        onOpenGist={() => setGistOpen(true)}
        onOpenData={() => setDataOpen(true)}
        onOpenRandom={() => setRandomOpen(true)}
        onAddNew={() => {
          setEditingQuestion(null);
          setActiveView('form');
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {activeView === 'questions' && (
          <>
            {/* Overview KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard
                label="Solved"
                value={solvedCount}
                subtext={`of ${questions.length}`}
                icon={<CheckCircle2 className="w-5 h-5" />}
                accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                onClick={() => updateFilter({ status: filters.status === 'Solved' ? 'All' : 'Solved' })}
              />
              <StatCard
                label="Easy / Med / Hard"
                value={`${easyCount} / ${mediumCount} / ${hardCount}`}
                icon={<Target className="w-5 h-5" />}
                accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
                onClick={() => setActiveView('analytics')}
              />
              <StatCard
                label="Patterns Tagged"
                value={allPatterns.length}
                subtext={`${allTopics.length} topics`}
                icon={<Flame className="w-5 h-5" />}
                accentClass="bg-violet-500/12 text-violet-600 dark:text-violet-400"
                onClick={() => setActiveView('analytics')}
              />
              <StatCard
                label="Due for Review"
                value={dueCount}
                icon={<Clock className="w-5 h-5" />}
                accentClass={
                  dueCount > 0
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'bg-slate-500/12 text-slate-500'
                }
                onClick={() => setActiveView('review')}
              />
            </div>

            <QuestionFilters
              filters={filters}
              onChange={updateFilter}
              onReset={() => setFilters(DEFAULT_FILTERS)}
              allTopics={allTopics}
              allPatterns={allPatterns}
              allCompanies={allCompanies}
              allSheets={allSheets}
              matchedCount={filteredQuestions.length}
              totalCount={questions.length}
              dueCount={dueCount}
            />

            {questions.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="w-6 h-6" />}
                title="No LeetCode questions tracked yet"
                description="Sync directly from your LeetCode account, import a JSON/CSV backup, or add your first problem manually with difficulty, topic, and pattern tags."
                action={
                  <>
                    <Button
                      variant="primary"
                      onClick={() => setLcSyncOpen(true)}
                      leftIcon={<RefreshCw className="w-4 h-4" />}
                    >
                      Sync from LeetCode
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingQuestion(null);
                        setActiveView('form');
                      }}
                      leftIcon={<Plus className="w-4 h-4" />}
                    >
                      Add Manually
                    </Button>
                  </>
                }
              />
            ) : filteredQuestions.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="w-6 h-6" />}
                title="No questions match your filters"
                description="Try clearing your search query or switching difficulty, topic, or pattern filters."
                action={
                  <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredQuestions.map((q) => (
                  <QuestionCard
                    key={q.id}
                    question={q}
                    onView={setViewingQuestion}
                    onEdit={(target) => {
                      setEditingQuestion(target);
                      setActiveView('form');
                    }}
                    onDelete={setDeleteTarget}
                    onCycleStatus={handleCycleStatus}
                    onFilterDifficulty={(difficulty) => updateFilter({ difficulty })}
                    onFilterTopic={(topic) => updateFilter({ topic })}
                    onFilterPattern={(pattern) => updateFilter({ pattern })}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeView === 'form' && (
          <QuestionFormView
            initial={editingQuestion}
            allTopics={allTopics}
            allPatterns={allPatterns}
            onSave={handleSaveQuestion}
            onCancel={() => {
              setEditingQuestion(null);
              setActiveView('questions');
            }}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView questions={questions} profile={profile} onJumpToFilter={jumpToFilter} />
        )}

        {activeView === 'review' && (
          <ReviewView questions={questions} onRate={handleRateReview} onView={setViewingQuestion} />
        )}
      </main>

      {/* Modals */}
      <QuestionDetailModal
        question={viewingQuestion}
        onClose={() => setViewingQuestion(null)}
        onEdit={(q) => {
          setEditingQuestion(q);
          setActiveView('form');
        }}
        onDelete={setDeleteTarget}
        onRateReview={handleRateReview}
      />

      <LeetCodeSyncModal
        open={lcSyncOpen}
        onClose={() => setLcSyncOpen(false)}
        questions={questions}
        gistConfig={gistConfig}
        onSyncedQuestions={handleSyncedQuestions}
        onImportJsonList={(items) => handleImportQuestions(items, 'merge')}
      />

      <GistSyncModal
        open={gistOpen}
        onClose={() => setGistOpen(false)}
        config={gistConfig}
        questions={questions}
        onSaveConfig={(cfg) => {
          setGistConfig(cfg);
          saveGistConfig(cfg);
        }}
        onPullSync={pullAndMergeGist}
        onDisconnect={() => {
          const empty: GistConfig = { token: '', gistId: '', lastSynced: '' };
          setGistConfig(empty);
          saveGistConfig(empty);
          setSyncState('idle');
          showToast('Disconnected GitHub Gist sync', 'info');
        }}
      />

      <DataModal
        open={dataOpen}
        onClose={() => setDataOpen(false)}
        questions={questions}
        onImport={handleImportQuestions}
        onClearAll={() => commitQuestions([], 'Cleared all local questions')}
      />

      <RandomSpotlightModal
        open={randomOpen}
        onClose={() => setRandomOpen(false)}
        questions={filteredQuestions.length > 0 ? filteredQuestions : questions}
        onViewQuestion={setViewingQuestion}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDeleteQuestion(deleteTarget);
        }}
        title="Delete question?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <LeetTrackApp />
    </ToastProvider>
  );
}
