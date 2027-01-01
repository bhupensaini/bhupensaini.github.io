import { useMemo } from 'react';
import { CheckCircle2, Clock, ExternalLink, Layers, Tag } from 'lucide-react';
import type { Question, ReviewRating } from '../types/question';
import { getReviewStatus } from '../utils/sm2';
import { Badge, Button, Card, difficultyToBadgeVariant, EmptyState } from './ui';

interface ReviewViewProps {
  questions: Question[];
  onRate: (q: Question, rating: ReviewRating) => void;
  onView: (q: Question) => void;
}

export function ReviewView({ questions, onRate, onView }: ReviewViewProps) {
  const { due, upcoming } = useMemo(() => {
    const withStatus = questions.map((q) => ({ q, rev: getReviewStatus(q) }));
    const dueList = withStatus
      .filter((x) => x.rev.state === 'overdue' || x.rev.state === 'due')
      .sort((a, b) => a.rev.daysDiff - b.rev.daysDiff);
    const upList = withStatus
      .filter((x) => x.rev.state === 'upcoming')
      .sort((a, b) => a.rev.daysDiff - b.rev.daysDiff)
      .slice(0, 12);
    return { due: dueList, upcoming: upList };
  }, [questions]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Spaced Repetition Queue</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            SM-2 scheduling brings back problems right before you forget the pattern.
          </p>
        </div>
        <Badge variant={due.length > 0 ? 'overdue' : 'solved'} icon={<Clock className="w-3 h-3" />}>
          {due.length} due now
        </Badge>
      </div>

      {due.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6" />}
          title="All caught up!"
          description="No questions are due for review right now. Add new questions or check your upcoming queue below."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {due.map(({ q, rev }) => (
            <Card key={q.id} padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onView(q)}
                    className="font-semibold text-sm text-slate-900 dark:text-white hover:text-indigo-500 cursor-pointer"
                  >
                    {q.number ? `#${q.number} ` : ''}
                    {q.title}
                  </button>
                  {q.url && (
                    <a
                      href={q.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-indigo-500"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={difficultyToBadgeVariant(q.difficulty)}>{q.difficulty}</Badge>
                  <Badge variant={rev.state === 'overdue' ? 'overdue' : 'due'}>{rev.label}</Badge>
                  {q.topics.slice(0, 3).map((t) => (
                    <Badge key={t} variant="topic" icon={<Tag className="w-2.5 h-2.5" />}>
                      {t}
                    </Badge>
                  ))}
                  {q.patterns.slice(0, 2).map((p) => (
                    <Badge key={p} variant="pattern" icon={<Layers className="w-2.5 h-2.5" />}>
                      {p}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <Button variant="danger" size="xs" onClick={() => onRate(q, 'again')}>
                  Again
                </Button>
                <Button variant="outline" size="xs" onClick={() => onRate(q, 'hard')}>
                  Hard
                </Button>
                <Button variant="primary" size="xs" onClick={() => onRate(q, 'good')}>
                  Good
                </Button>
                <Button variant="success" size="xs" onClick={() => onRate(q, 'easy')}>
                  Easy
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <Card padding="lg" className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Upcoming Reviews</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcoming.map(({ q, rev }) => (
              <div key={q.id} className="py-2.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onView(q)}
                  className="text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-indigo-500 text-left truncate cursor-pointer"
                >
                  {q.number ? `#${q.number} ` : ''}
                  {q.title}
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={difficultyToBadgeVariant(q.difficulty)}>{q.difficulty}</Badge>
                  <Badge variant="neutral">{rev.label}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
