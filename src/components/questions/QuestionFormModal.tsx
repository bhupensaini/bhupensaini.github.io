import { useEffect, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import {
  Button,
  Input,
  Modal,
  Select,
  TagInput,
  Textarea,
} from '@/components/ui';
import { COMMON_TOPICS, LANGUAGES, PATTERN_NAMES, inferPatterns } from '@/data/taxonomy';
import { fetchQuestionBySlug } from '@/services/leetcodeSync';
import { cn, parseLeetCodeSlug, slugify } from '@/lib/utils';
import type { Difficulty, Question, QuestionFormData, QuestionStatus } from '@/types/question';

interface QuestionFormModalProps {
  open: boolean;
  onClose: () => void;
  editingQuestion: Question | null;
  onSave: (data: QuestionFormData, existingId?: string) => void;
  existingTopics: string[];
  existingPatterns: string[];
}

const emptyForm = (): QuestionFormData => ({
  frontendId: undefined,
  title: '',
  slug: '',
  url: '',
  difficulty: 'Medium',
  status: 'Solved',
  topics: [],
  patterns: [],
  timeComplexity: '',
  spaceComplexity: '',
  language: 'TypeScript',
  notes: '',
  code: '',
  confidence: 3,
  solvedAt: new Date().toISOString().slice(0, 10),
  starred: false,
});

export function QuestionFormModal({
  open,
  onClose,
  editingQuestion,
  onSave,
  existingTopics,
  existingPatterns,
}: QuestionFormModalProps) {
  const [form, setForm] = useState<QuestionFormData>(emptyForm);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLookupError(null);
    setFormError(null);
    setLookupInput('');
    if (editingQuestion) {
      setForm({
        frontendId: editingQuestion.frontendId,
        title: editingQuestion.title,
        slug: editingQuestion.slug,
        url: editingQuestion.url,
        difficulty: editingQuestion.difficulty,
        status: editingQuestion.status,
        topics: [...editingQuestion.topics],
        patterns: [...editingQuestion.patterns],
        timeComplexity: editingQuestion.timeComplexity ?? '',
        spaceComplexity: editingQuestion.spaceComplexity ?? '',
        language: editingQuestion.language ?? 'TypeScript',
        notes: editingQuestion.notes ?? '',
        code: editingQuestion.code ?? '',
        confidence: editingQuestion.confidence,
        solvedAt: editingQuestion.solvedAt.slice(0, 10),
        starred: Boolean(editingQuestion.starred),
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, editingQuestion]);

  const topicSuggestions = Array.from(new Set([...COMMON_TOPICS, ...existingTopics]));
  const patternSuggestions = Array.from(new Set([...PATTERN_NAMES, ...existingPatterns]));

  const handleFetchFromLeetCode = async () => {
    const slug = parseLeetCodeSlug(lookupInput || form.url || form.title);
    if (!slug) {
      setLookupError('Enter a LeetCode problem URL or slug (e.g. "two-sum").');
      return;
    }
    setLookupLoading(true);
    setLookupError(null);
    try {
      const meta = await fetchQuestionBySlug(slug);
      setForm((prev) => ({
        ...prev,
        frontendId: meta.frontendId ?? prev.frontendId,
        title: meta.title,
        slug: meta.slug,
        url: meta.url,
        difficulty: meta.difficulty,
        topics: meta.topics.length > 0 ? meta.topics : prev.topics,
        patterns: meta.patterns.length > 0 ? meta.patterns : prev.patterns,
      }));
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Failed to fetch problem metadata.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleAutoTagPatterns = () => {
    const guessed = inferPatterns(form.title, form.topics);
    if (guessed.length > 0) {
      setForm((prev) => ({
        ...prev,
        patterns: Array.from(new Set([...prev.patterns, ...guessed])),
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Question title is required.');
      return;
    }
    const slug = form.slug.trim() || parseLeetCodeSlug(form.url) || slugify(form.title);
    const url =
      form.url.trim() || `https://leetcode.com/problems/${slug}/`;
    onSave(
      {
        ...form,
        title: form.title.trim(),
        slug,
        url,
      },
      editingQuestion?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingQuestion ? 'Edit Question' : 'Add LeetCode Question'}
      description="Tag by difficulty, topics, and problem-solving patterns. Auto-fill directly from LeetCode."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="question-form">
            {editingQuestion ? 'Save Changes' : 'Add Question'}
          </Button>
        </>
      }
    >
      <form id="question-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Auto-fetch bar */}
        <div className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="Paste LeetCode URL or slug (e.g. two-sum)"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleFetchFromLeetCode();
                }
              }}
            />
            <Button
              variant="secondary"
              loading={lookupLoading}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" />}
              onClick={() => void handleFetchFromLeetCode()}
              className="shrink-0"
            >
              Auto-fill
            </Button>
          </div>
          {lookupError && <p className="text-xs text-rose-500">{lookupError}</p>}
        </div>

        {/* Basic info */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <Input
            label="ID #"
            type="number"
            placeholder="1"
            containerClassName="sm:col-span-2"
            value={form.frontendId ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                frontendId: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
          />
          <Input
            label="Title *"
            placeholder="Two Sum"
            containerClassName="sm:col-span-7"
            value={form.title}
            error={formError ?? undefined}
            onChange={(e) => {
              setFormError(null);
              const title = e.target.value;
              setForm((prev) => ({
                ...prev,
                title,
                slug: editingQuestion ? prev.slug : slugify(title),
              }));
            }}
          />
          <Select<Difficulty>
            label="Difficulty"
            containerClassName="sm:col-span-3"
            value={form.difficulty}
            onChange={(difficulty) => setForm((prev) => ({ ...prev, difficulty }))}
            options={[
              { label: 'Easy', value: 'Easy' },
              { label: 'Medium', value: 'Medium' },
              { label: 'Hard', value: 'Hard' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <Input
            label="LeetCode URL"
            placeholder="https://leetcode.com/problems/two-sum/"
            containerClassName="sm:col-span-6"
            value={form.url}
            onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))}
          />
          <Select<QuestionStatus>
            label="Status"
            containerClassName="sm:col-span-3"
            value={form.status}
            onChange={(status) => setForm((prev) => ({ ...prev, status }))}
            options={[
              { label: 'Solved', value: 'Solved' },
              { label: 'Needs Revision', value: 'Needs Revision' },
              { label: 'Attempted', value: 'Attempted' },
            ]}
          />
          <Input
            label="Solved Date"
            type="date"
            containerClassName="sm:col-span-3"
            value={form.solvedAt}
            onChange={(e) => setForm((prev) => ({ ...prev, solvedAt: e.target.value }))}
          />
        </div>

        {/* Tags */}
        <TagInput
          label="Topics"
          badgeVariant="topic"
          values={form.topics}
          onChange={(topics) => setForm((prev) => ({ ...prev, topics }))}
          suggestions={topicSuggestions}
          placeholder="e.g. Array, Hash Table, Sliding Window..."
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Patterns</span>
            <button
              type="button"
              onClick={handleAutoTagPatterns}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Suggest from topics
            </button>
          </div>
          <TagInput
            badgeVariant="pattern"
            values={form.patterns}
            onChange={(patterns) => setForm((prev) => ({ ...prev, patterns }))}
            suggestions={patternSuggestions}
            placeholder="e.g. Two Pointers, Monotonic Stack, Top K / Heap..."
          />
        </div>

        {/* Metadata row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <Input
            label="Time Complexity"
            placeholder="O(n)"
            containerClassName="sm:col-span-3"
            value={form.timeComplexity}
            onChange={(e) => setForm((prev) => ({ ...prev, timeComplexity: e.target.value }))}
          />
          <Input
            label="Space Complexity"
            placeholder="O(1)"
            containerClassName="sm:col-span-3"
            value={form.spaceComplexity}
            onChange={(e) => setForm((prev) => ({ ...prev, spaceComplexity: e.target.value }))}
          />
          <Select
            label="Language"
            containerClassName="sm:col-span-3"
            value={form.language}
            onChange={(language) => setForm((prev) => ({ ...prev, language }))}
            options={LANGUAGES.map((l) => ({ label: l, value: l }))}
          />
          <div className="sm:col-span-3">
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Confidence ({form.confidence}/5)
            </span>
            <div className="flex items-center gap-1 h-9">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, confidence: lvl }))}
                  className={cn(
                    'flex-1 h-8 rounded-md text-xs font-mono font-medium border transition-colors cursor-pointer',
                    lvl <= form.confidence
                      ? 'bg-[var(--accent-soft)] border-[var(--pattern-border)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Textarea
          label="Approach & Key Takeaways"
          rows={3}
          placeholder="Key insight, edge cases, why this pattern applies..."
          value={form.notes}
          onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
        />

        <Textarea
          label="Solution Snippet (optional)"
          rows={5}
          className="font-mono text-xs leading-relaxed"
          placeholder="Paste your clean solution or template..."
          value={form.code}
          onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
        />

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.starred}
            onChange={(e) => setForm((prev) => ({ ...prev, starred: e.target.checked }))}
            className="accent-amber-500 rounded"
          />
          <Star className={cn('h-3.5 w-3.5', form.starred && 'text-amber-400 fill-current')} />
          Star this problem for quick access before interviews
        </label>
      </form>
    </Modal>
  );
}
