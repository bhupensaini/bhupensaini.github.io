import { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ProgressBar,
  Select,
  difficultyToBadgeVariant,
} from '@/components/ui';
import type { Difficulty, Question, QuestionStatus } from '@/types/question';

interface FlashcardViewProps {
  questions: Question[];
  onUpdateQuestion: (id: string, patch: Partial<Question>) => void;
  onGoToSync: () => void;
}

type DiffFilter = 'All' | Difficulty;
type StatusFilter = 'All' | QuestionStatus;

export function FlashcardView({
  questions,
  onUpdateQuestion,
  onGoToSync,
}: FlashcardViewProps) {
  const [diffFilter, setDiffFilter] = useState<DiffFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [hideDifficulty, setHideDifficulty] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [gotItCount, setGotItCount] = useState(0);
  const [timeInput, setTimeInput] = useState('');
  const [spaceInput, setSpaceInput] = useState('');
  const [editingComplexity, setEditingComplexity] = useState(false);

  const deck = useMemo(() => {
    const filtered = questions.filter((q) => {
      if (diffFilter !== 'All' && q.difficulty !== diffFilter) return false;
      if (statusFilter !== 'All' && q.status !== statusFilter) return false;
      return true;
    });
    if (shuffleSeed === 0) return filtered;
    const copy = [...filtered];
    let s = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [questions, diffFilter, statusFilter, shuffleSeed]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [diffFilter, statusFilter, shuffleSeed]);

  const current = deck[index] ?? null;

  useEffect(() => {
    setTimeInput(current?.timeComplexity ?? '');
    setSpaceInput(current?.spaceComplexity ?? '');
    setEditingComplexity(false);
  }, [current?.id, current?.timeComplexity, current?.spaceComplexity]);

  const goNext = () => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev + 1) % deck.length);
  };

  const goPrev = () => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev - 1 + deck.length) % deck.length);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) {
        return;
      }
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleRate = (rating: 'revise' | 'okay' | 'got-it') => {
    if (!current) return;
    setReviewedCount((c) => c + 1);
    if (rating === 'revise') {
      onUpdateQuestion(current.id, {
        status: 'Needs Revision',
        confidence: Math.max(1, current.confidence - 1) as 1 | 2 | 3 | 4 | 5,
      });
    } else if (rating === 'got-it') {
      setGotItCount((c) => c + 1);
      onUpdateQuestion(current.id, {
        status: 'Solved',
        confidence: Math.min(5, current.confidence + 1) as 1 | 2 | 3 | 4 | 5,
      });
    }
    goNext();
  };

  if (questions.length === 0) {
    return (
      <EmptyState
        icon={<Brain className="h-5 w-5" />}
        title="No questions to practice yet"
        description="Sync your LeetCode account or add questions manually to start practicing pattern and complexity recall with Flashcards."
        action={
          <Button variant="primary" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={onGoToSync}>
            Go to Sync
          </Button>
        }
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Controls */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select<DiffFilter>
            value={diffFilter}
            onChange={setDiffFilter}
            containerClassName="w-36"
            options={[
              { label: 'All Levels', value: 'All' },
              { label: 'Easy', value: 'Easy' },
              { label: 'Medium', value: 'Medium' },
              { label: 'Hard', value: 'Hard' },
            ]}
          />
          <Select<StatusFilter>
            value={statusFilter}
            onChange={setStatusFilter}
            containerClassName="w-40"
            options={[
              { label: 'All Statuses', value: 'All' },
              { label: 'Needs Revision', value: 'Needs Revision' },
              { label: 'Solved', value: 'Solved' },
              { label: 'Attempted', value: 'Attempted' },
            ]}
          />
          <Button
            variant="ghost"
            size="sm"
            leftIcon={hideDifficulty ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            onClick={() => setHideDifficulty((prev) => !prev)}
          >
            {hideDifficulty ? 'Show Difficulty' : 'Hide Difficulty'}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Shuffle className="h-3.5 w-3.5" />}
            onClick={() => setShuffleSeed((s) => s + 1)}
          >
            Shuffle
          </Button>
          {reviewedCount > 0 && (
            <Badge variant="success">
              {gotItCount}/{reviewedCount} recalled
            </Badge>
          )}
        </div>
      </Card>

      {deck.length === 0 || !current ? (
        <EmptyState
          icon={<Brain className="h-5 w-5" />}
          title="No cards match these filters"
          description="Try switching Difficulty or Status back to All to practice more problems."
          action={
            <Button
              variant="secondary"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => {
                setDiffFilter('All');
                setStatusFilter('All');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Progress */}
          <ProgressBar
            value={index + 1}
            max={deck.length}
            label={`Card ${index + 1} of ${deck.length}`}
            showCount
            variant="accent"
          />

          {/* Flashcard */}
          <Card
            key={`${current.id}-${flipped ? 'back' : 'front'}`}
            padding="lg"
            interactive
            onClick={() => setFlipped((prev) => !prev)}
            className={`card-flip-in min-h-[320px] flex flex-col justify-between transition-all ${
              !hideDifficulty
                ? current.difficulty === 'Easy'
                  ? 'border-emerald-500/30 hover:border-emerald-500/50'
                  : current.difficulty === 'Medium'
                    ? 'border-amber-500/30 hover:border-amber-500/50'
                    : 'border-rose-500/30 hover:border-rose-500/50'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {current.frontendId !== undefined && (
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    #{current.frontendId}
                  </span>
                )}
                {!hideDifficulty && (
                  <Badge variant={difficultyToBadgeVariant(current.difficulty)} dot>
                    {current.difficulty}
                  </Badge>
                )}
                <Badge
                  variant={
                    current.status === 'Solved'
                      ? 'success'
                      : current.status === 'Needs Revision'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {current.status}
                </Badge>
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {flipped ? 'Answer' : 'Prompt'}
              </span>
            </div>

            {!flipped ? (
              <div className="my-10 text-center space-y-3">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {current.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Which <strong>pattern</strong> and <strong>time / space complexity</strong> would you use?
                </p>
                <p className="text-xs text-[var(--text-muted)] pt-2">
                  Click anywhere or press <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px]">Space</kbd> to flip
                </p>
              </div>
            ) : (
              <div className="my-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                    {current.title}
                  </h2>
                  <a
                    href={current.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline shrink-0"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Patterns
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {current.patterns.length > 0 ? (
                      current.patterns.map((p) => (
                        <Badge key={p} variant="pattern" size="md">
                          {p}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">No pattern tagged yet</span>
                    )}
                  </div>
                </div>

                <div
                  className="grid grid-cols-2 gap-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {editingComplexity || (!current.timeComplexity && !current.spaceComplexity) ? (
                    <>
                      <Input
                        label="Time Complexity"
                        placeholder="e.g. O(n log n)"
                        value={timeInput}
                        onChange={(e) => setTimeInput(e.target.value)}
                      />
                      <div className="flex items-end gap-1.5">
                        <Input
                          label="Space Complexity"
                          placeholder="e.g. O(n)"
                          value={spaceInput}
                          onChange={(e) => setSpaceInput(e.target.value)}
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          className="h-9 shrink-0"
                          onClick={() => {
                            onUpdateQuestion(current.id, {
                              timeComplexity: timeInput.trim() || undefined,
                              spaceComplexity: spaceInput.trim() || undefined,
                            });
                            setEditingComplexity(false);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div
                        className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] cursor-pointer hover:border-[var(--border-strong)]"
                        onClick={() => setEditingComplexity(true)}
                        title="Click to edit complexity"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Time Complexity
                        </div>
                        <div className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                          {current.timeComplexity || 'Add…'}
                        </div>
                      </div>
                      <div
                        className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] cursor-pointer hover:border-[var(--border-strong)]"
                        onClick={() => setEditingComplexity(true)}
                        title="Click to edit complexity"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Space Complexity
                        </div>
                        <div className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                          {current.spaceComplexity || 'Add…'}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {current.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {current.topics.map((t) => (
                      <Badge key={t} variant="topic">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}

                {current.notes && (
                  <div className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {current.notes}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <span>Confidence: {current.confidence} / 5</span>
              <span>Click card to {flipped ? 'hide answer' : 'reveal answer'}</span>
            </div>
          </Card>

          {/* Navigation & Self-Rating */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ChevronLeft className="h-4 w-4" />}
              onClick={goPrev}
            >
              Previous
            </Button>

            {flipped ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRate('revise')}
                  className="text-amber-500 border-amber-500/40 hover:bg-amber-500/10"
                >
                  Needs Revision
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleRate('okay')}>
                  Okay
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => handleRate('got-it')}
                >
                  Got it
                </Button>
              </div>
            ) : (
              <Button variant="primary" size="sm" onClick={() => setFlipped(true)}>
                Reveal Answer
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ChevronRight className="h-4 w-4" />}
              onClick={goNext}
            >
              Next
            </Button>
          </div>

          <div className="flex items-center justify-center gap-4 text-[11px] text-[var(--text-muted)] pt-1">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10px]">
                &larr;
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10px]">
                &rarr;
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10px]">
                Space
              </kbd>
              <span>Flip card</span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
