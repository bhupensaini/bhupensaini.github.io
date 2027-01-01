import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Drawer,
  Select,
  difficultyToBadgeVariant,
} from '@/components/ui';
import { cn, formatShortDate } from '@/lib/utils';
import type { Question, QuestionStatus } from '@/types/question';

interface QuestionDetailDrawerProps {
  question: Question | null;
  onClose: () => void;
  onEdit: (q: Question) => void;
  onDelete: (q: Question) => void;
  onUpdate: (id: string, patch: Partial<Question>) => void;
  onFilterByTopic: (topic: string) => void;
  onFilterByPattern: (pattern: string) => void;
}

export function QuestionDetailDrawer({
  question,
  onClose,
  onEdit,
  onDelete,
  onUpdate,
  onFilterByTopic,
  onFilterByPattern,
}: QuestionDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!question?.code) return;
    try {
      await navigator.clipboard.writeText(question.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <Drawer
      open={Boolean(question)}
      onClose={onClose}
      title={
        question ? (
          <div className="flex items-center gap-2">
            {question.frontendId !== undefined && (
              <span className="font-mono text-sm text-[var(--text-muted)]">
                #{question.frontendId}
              </span>
            )}
            <span className="truncate">{question.title}</span>
          </div>
        ) : null
      }
      subtitle={
        question ? (
          <>
            <Badge variant={difficultyToBadgeVariant(question.difficulty)} dot>
              {question.difficulty}
            </Badge>
            <span>Solved {formatShortDate(question.solvedAt)}</span>
            {question.acceptanceRate !== undefined && (
              <span className="font-mono">AC {question.acceptanceRate}%</span>
            )}
            {question.source === 'leetcode' && (
              <Badge variant="success">Synced</Badge>
            )}
            {question.source === 'sample' && (
              <Badge variant="default">Sample</Badge>
            )}
          </>
        ) : null
      }
      headerActions={
        question ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onUpdate(question.id, { starred: !question.starred })}
              aria-label="Toggle star"
              className={cn(question.starred && 'text-amber-400')}
            >
              <Star className={cn('h-4 w-4', question.starred && 'fill-current')} />
            </Button>
            <a
              href={question.url}
              target="_blank"
              rel="noreferrer"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              title="Open on LeetCode"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </>
        ) : null
      }
      footer={
        question ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => onDelete(question)}
              className="text-rose-500 hover:text-rose-400"
            >
              Delete
            </Button>
            <div className="flex items-center gap-2">
              <a
                href={question.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Open LeetCode
                <ExternalLink className="h-3 w-3" />
              </a>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => onEdit(question)}
              >
                Edit
              </Button>
            </div>
          </>
        ) : null
      }
    >
      {question && (
        <div className="space-y-5">
          {/* Quick status & confidence controls */}
          <Card padding="sm" className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--bg-canvas)]/60">
            <Select<QuestionStatus>
              label="Status"
              value={question.status}
              onChange={(status) => onUpdate(question.id, { status })}
              options={[
                { label: 'Solved', value: 'Solved' },
                { label: 'Needs Revision', value: 'Needs Revision' },
                { label: 'Attempted', value: 'Attempted' },
              ]}
            />
            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Confidence ({question.confidence}/5)
              </span>
              <div className="flex items-center gap-1 h-9">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdate(question.id, { confidence: lvl })}
                    className={cn(
                      'flex-1 h-8 rounded-md text-xs font-mono font-medium border transition-colors cursor-pointer',
                      lvl <= question.confidence
                        ? 'bg-[var(--accent-soft)] border-[var(--pattern-border)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Complexity */}
          {(question.timeComplexity || question.spaceComplexity || question.language) && (
            <div className="grid grid-cols-3 gap-2.5">
              <Card padding="sm">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Time
                </div>
                <div className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1">
                  {question.timeComplexity || '—'}
                </div>
              </Card>
              <Card padding="sm">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Space
                </div>
                <div className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1">
                  {question.spaceComplexity || '—'}
                </div>
              </Card>
              <Card padding="sm">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Language
                </div>
                <div className="text-xs font-semibold text-[var(--text-primary)] mt-1">
                  {question.language || '—'}
                </div>
              </Card>
            </div>
          )}

          {/* Patterns */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Patterns
            </h4>
            {question.patterns.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {question.patterns.map((pattern) => (
                  <Badge
                    key={pattern}
                    variant="pattern"
                    size="md"
                    onClick={() => {
                      onFilterByPattern(pattern);
                      onClose();
                    }}
                  >
                    {pattern}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                No pattern tags yet. Click Edit to categorize.
              </p>
            )}
          </div>

          {/* Topics */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Topics
            </h4>
            {question.topics.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {question.topics.map((topic) => (
                  <Badge
                    key={topic}
                    variant="topic"
                    size="md"
                    onClick={() => {
                      onFilterByTopic(topic);
                      onClose();
                    }}
                  >
                    {topic}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No topic tags yet.</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Approach &amp; Notes
            </h4>
            <Card padding="sm" className="bg-[var(--bg-canvas)]/70">
              {question.notes ? (
                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {question.notes}
                </p>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No notes recorded. Capture your key intuition or edge cases via Edit.
                </p>
              )}
            </Card>
          </div>

          {/* Code */}
          {question.code && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Solution Snippet {question.language ? `(${question.language})` : ''}
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={
                    copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />
                  }
                  onClick={() => void handleCopyCode()}
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <pre className="p-3.5 rounded-xl bg-[#0d1117] text-slate-200 border border-[var(--border-subtle)] text-xs font-mono leading-relaxed overflow-x-auto">
                <code>{question.code}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
