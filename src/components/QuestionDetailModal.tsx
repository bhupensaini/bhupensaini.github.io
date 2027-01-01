import { useState } from 'react';
import { Copy, ExternalLink, Layers, Pencil, Tag, Trash2 } from 'lucide-react';
import type { Question, ReviewRating } from '../types/question';
import { formatDate, formatDurationShort, renderMarkdown } from '../utils/format';
import { getReviewStatus } from '../utils/sm2';
import { Badge, Button, difficultyToBadgeVariant, Modal, statusToBadgeVariant, Tabs, useToast } from './ui';

interface QuestionDetailModalProps {
  question: Question | null;
  onClose: () => void;
  onEdit: (q: Question) => void;
  onDelete: (q: Question) => void;
  onRateReview: (q: Question, rating: ReviewRating) => void;
}

export function QuestionDetailModal({
  question,
  onClose,
  onEdit,
  onDelete,
  onRateReview,
}: QuestionDetailModalProps) {
  const { showToast } = useToast();
  const [activeApproachIdx, setActiveApproachIdx] = useState(0);

  if (!question) return null;

  const review = getReviewStatus(question);
  const safeIdx = activeApproachIdx < question.approaches.length ? activeApproachIdx : 0;
  const activeApproach = question.approaches[safeIdx];

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Code copied to clipboard!');
    } catch {
      showToast('Could not copy to clipboard', 'error');
    }
  };

  return (
    <Modal
      open={Boolean(question)}
      onClose={onClose}
      title={`${question.number ? `#${question.number} ` : ''}${question.title}`}
      subtitle={`Updated ${formatDate(question.updatedAt)} · ${question.solveQuality}`}
      maxWidth="3xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-rose-500"
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => {
              onClose();
              onDelete(question);
            }}
          >
            Delete
          </Button>
          <div className="flex items-center gap-2">
            {question.url && (
              <a
                href={question.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                LeetCode
              </a>
            )}
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Pencil className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onEdit(question);
              }}
            >
              Edit
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={difficultyToBadgeVariant(question.difficulty)}>{question.difficulty}</Badge>
          <Badge variant={statusToBadgeVariant(question.status)}>{question.status}</Badge>
          <Badge variant={review.state === 'overdue' ? 'overdue' : review.state === 'due' ? 'due' : 'neutral'}>
            Review: {review.label}
          </Badge>
          {question.timeSpentSec > 0 && <Badge variant="neutral">Time: {formatDurationShort(question.timeSpentSec)}</Badge>}
          <Badge variant="neutral">Attempts: {question.attempts}</Badge>
        </div>

        {/* Topics / Patterns / Companies / Sheets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Tag className="w-3 h-3 text-indigo-500" /> Topics
            </div>
            <div className="flex flex-wrap gap-1.5">
              {question.topics.length > 0 ? (
                question.topics.map((t) => (
                  <Badge key={t} variant="topic">
                    {t}
                  </Badge>
                ))
              ) : (
                <span className="text-slate-400">No topics tagged</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3 text-violet-500" /> Patterns
            </div>
            <div className="flex flex-wrap gap-1.5">
              {question.patterns.length > 0 ? (
                question.patterns.map((p) => (
                  <Badge key={p} variant="pattern">
                    {p}
                  </Badge>
                ))
              ) : (
                <span className="text-slate-400">No patterns tagged</span>
              )}
            </div>
          </div>
        </div>

        {(question.companies.length > 0 || question.sheets.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {question.sheets.map((s) => (
              <Badge key={s} variant="sheet">
                {s}
              </Badge>
            ))}
            {question.companies.map((c) => (
              <Badge key={c} variant="company">
                {c}
              </Badge>
            ))}
          </div>
        )}

        {/* Notes */}
        {question.notes.trim() && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Notes</h3>
            <div
              className="markdown-preview p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(question.notes) }}
            />
          </div>
        )}

        {/* Code Approaches */}
        {question.approaches.length > 0 && activeApproach && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Solutions</h3>
              {question.approaches.length > 1 && (
                <Tabs
                  activeId={String(safeIdx)}
                  onChange={(id) => setActiveApproachIdx(Number(id))}
                  items={question.approaches.map((a, i) => ({ id: String(i), label: a.name }))}
                />
              )}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{activeApproach.name}</span>
                  <Badge variant="neutral">{activeApproach.language}</Badge>
                  {activeApproach.timeComplexity && (
                    <span className="font-mono text-emerald-400">T: {activeApproach.timeComplexity}</span>
                  )}
                  {activeApproach.spaceComplexity && (
                    <span className="font-mono text-sky-400">S: {activeApproach.spaceComplexity}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => handleCopyCode(activeApproach.code)}
                  leftIcon={<Copy className="w-3 h-3" />}
                  className="text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  Copy
                </Button>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed max-h-80">
                <code>{activeApproach.code || '// No code saved yet'}</code>
              </pre>
            </div>
          </div>
        )}

        {/* Spaced Repetition Rating */}
        <div className="p-3.5 rounded-xl bg-indigo-500/8 border border-indigo-500/20 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
              Spaced Repetition Review (SM-2)
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Interval: {question.intervalDays}d · Reviews: {question.reviewCount}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { id: 'again', label: 'Again', variant: 'danger' },
                { id: 'hard', label: 'Hard', variant: 'outline' },
                { id: 'good', label: 'Good', variant: 'primary' },
                { id: 'easy', label: 'Easy', variant: 'success' },
              ] as const
            ).map((btn) => (
              <Button
                key={btn.id}
                variant={btn.variant}
                size="sm"
                onClick={() => onRateReview(question, btn.id)}
              >
                {btn.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
