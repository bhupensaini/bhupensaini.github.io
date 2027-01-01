import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, difficultyToBadgeVariant } from '@/components/ui';
import { cn, formatRelativeDate } from '@/lib/utils';
import type { Question } from '@/types/question';

interface QuestionTableProps {
  questions: Question[];
  onSelect: (q: Question) => void;
  onEdit: (q: Question) => void;
  onDelete: (q: Question) => void;
  onToggleStar: (id: string) => void;
  onCycleStatus: (id: string) => void;
  onClickTopic: (topic: string) => void;
  onClickPattern: (pattern: string) => void;
}

function StatusIcon({ status }: { status: Question['status'] }) {
  if (status === 'Solved') {
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  }
  if (status === 'Needs Revision') {
    return <RefreshCw className="h-4 w-4 text-amber-500" />;
  }
  return <Clock className="h-4 w-4 text-indigo-400" />;
}

export function ConfidenceDots({ value }: { value: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" title={`Confidence: ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            n <= value ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
          )}
        />
      ))}
    </div>
  );
}

export function QuestionTable({
  questions,
  onSelect,
  onEdit,
  onDelete,
  onToggleStar,
  onCycleStatus,
  onClickTopic,
  onClickPattern,
}: QuestionTableProps) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 backdrop-blur-md">
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-2.5 pl-3 pr-1 w-10 text-center">St</th>
              <th className="py-2.5 px-2.5 min-w-[180px]">Problem</th>
              <th className="py-2.5 px-2 w-24">Difficulty</th>
              <th className="py-2.5 px-2">Patterns</th>
              <th className="py-2.5 px-2 hidden md:table-cell">Topics</th>
              <th className="py-2.5 px-2 w-20 hidden 2xl:table-cell">Conf</th>
              <th className="py-2.5 px-2 w-20 hidden xl:table-cell">Solved</th>
              <th className="py-2.5 pl-1 pr-3 w-[104px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {questions.map((q) => (
              <tr
                key={q.id}
                onClick={() => onSelect(q)}
                className="group border-l-2 border-l-transparent hover:border-l-[var(--accent)] hover:bg-[var(--bg-hover)]/65 transition-all cursor-pointer"
              >
                <td
                  className="py-3 pl-3 pr-1 text-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCycleStatus(q.id);
                  }}
                >
                  <button
                    type="button"
                    title={`Status: ${q.status} (click to cycle)`}
                    className="p-1 rounded-md hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                  >
                    <StatusIcon status={q.status} />
                  </button>
                </td>
                <td className="py-3 px-2.5 max-w-[280px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {q.frontendId !== undefined && (
                      <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                        #{q.frontendId}
                      </span>
                    )}
                    <span className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors truncate">
                      {q.title}
                    </span>
                    <a
                      href={q.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="Open on LeetCode"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  {(q.timeComplexity || q.language || q.source === 'leetcode') && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-[var(--text-muted)]">
                      {q.timeComplexity && (
                        <span className="font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                          T: {q.timeComplexity}
                        </span>
                      )}
                      {q.spaceComplexity && (
                        <span className="font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                          S: {q.spaceComplexity}
                        </span>
                      )}
                      {q.language && <span>{q.language}</span>}
                      {q.source === 'leetcode' && (
                        <span className="text-emerald-500">Synced</span>
                      )}
                    </div>
                  )}
                </td>
                <td className="py-3 px-2">
                  <Badge variant={difficultyToBadgeVariant(q.difficulty)} dot>
                    {q.difficulty}
                  </Badge>
                </td>
                <td className="py-3 px-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-wrap gap-1">
                    {q.patterns.length > 0 ? (
                      q.patterns.slice(0, 2).map((p) => (
                        <Badge key={p} variant="pattern" dot onClick={() => onClickPattern(p)}>
                          {p}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">—</span>
                    )}
                    {q.patterns.length > 2 && (
                      <Badge variant="default">+{q.patterns.length - 2}</Badge>
                    )}
                  </div>
                </td>
                <td className="py-3 px-2 hidden md:table-cell" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-wrap gap-1">
                    {q.topics.length > 0 ? (
                      q.topics.slice(0, 2).map((t) => (
                        <Badge key={t} variant="topic" onClick={() => onClickTopic(t)}>
                          {t}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">—</span>
                    )}
                    {q.topics.length > 2 && (
                      <Badge variant="default">+{q.topics.length - 2}</Badge>
                    )}
                  </div>
                </td>
                <td className="py-3 px-2 hidden 2xl:table-cell">
                  <ConfidenceDots value={q.confidence} />
                </td>
                <td className="py-3 px-2 hidden xl:table-cell text-xs text-[var(--text-muted)] whitespace-nowrap">
                  {formatRelativeDate(q.solvedAt)}
                </td>
                <td
                  className="py-3 pl-1 pr-3 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onToggleStar(q.id)}
                      aria-label={q.starred ? 'Unstar question' : 'Star question'}
                      className={cn('h-7 w-7', q.starred ? 'text-amber-400' : '')}
                    >
                      <Star className={cn('h-3.5 w-3.5', q.starred && 'fill-current')} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(q)}
                      aria-label="Edit question"
                      className="h-7 w-7"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(q)}
                      aria-label="Delete question"
                      className="h-7 w-7 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
