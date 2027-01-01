import { ExternalLink, Pencil, Star, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardFooter,
  difficultyToBadgeVariant,
} from '@/components/ui';
import { cn, formatRelativeDate } from '@/lib/utils';
import { ConfidenceDots } from './QuestionTable';
import type { Question } from '@/types/question';

interface QuestionCardGridProps {
  questions: Question[];
  onSelect: (q: Question) => void;
  onEdit: (q: Question) => void;
  onDelete: (q: Question) => void;
  onToggleStar: (id: string) => void;
  onClickTopic: (topic: string) => void;
  onClickPattern: (pattern: string) => void;
}

export function QuestionCardGrid({
  questions,
  onSelect,
  onEdit,
  onDelete,
  onToggleStar,
  onClickTopic,
  onClickPattern,
}: QuestionCardGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {questions.map((q) => (
        <Card
          key={q.id}
          interactive
          onClick={() => onSelect(q)}
          className="flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={difficultyToBadgeVariant(q.difficulty)} dot>
                  {q.difficulty}
                </Badge>
                <Badge
                  variant={
                    q.status === 'Solved'
                      ? 'success'
                      : q.status === 'Needs Revision'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {q.status}
                </Badge>
              </div>
              <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onToggleStar(q.id)}
                  className={cn('h-7 w-7', q.starred && 'text-amber-400')}
                  aria-label="Toggle star"
                >
                  <Star className={cn('h-3.5 w-3.5', q.starred && 'fill-current')} />
                </Button>
                <a
                  href={q.url}
                  target="_blank"
                  rel="noreferrer"
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  title="Open on LeetCode"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                {q.frontendId !== undefined && (
                  <span className="font-mono text-[var(--text-muted)] mr-1.5">
                    #{q.frontendId}
                  </span>
                )}
                {q.title}
              </h3>
              {q.notes && (
                <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                  {q.notes}
                </p>
              )}
            </div>

            <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
              {q.patterns.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {q.patterns.map((p) => (
                    <Badge key={p} variant="pattern" onClick={() => onClickPattern(p)}>
                      {p}
                    </Badge>
                  ))}
                </div>
              )}
              {q.topics.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {q.topics.slice(0, 3).map((t) => (
                    <Badge key={t} variant="topic" onClick={() => onClickTopic(t)}>
                      {t}
                    </Badge>
                  ))}
                  {q.topics.length > 3 && (
                    <Badge variant="default">+{q.topics.length - 3}</Badge>
                  )}
                </div>
              )}
            </div>
          </div>

          <CardFooter className="mt-4 pt-3">
            <div className="flex items-center gap-2.5 text-[11px] text-[var(--text-muted)]">
              <ConfidenceDots value={q.confidence} />
              <span>{formatRelativeDate(q.solvedAt)}</span>
            </div>
            <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(q)}
                aria-label="Edit"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 hover:text-rose-400"
                onClick={() => onDelete(q)}
                aria-label="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
