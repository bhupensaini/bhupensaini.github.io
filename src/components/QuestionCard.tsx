import {
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  Layers,
  Pencil,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Question } from '../types/question';
import { formatDurationShort, formatRelativeDate } from '../utils/format';
import { getReviewStatus } from '../utils/sm2';
import { Badge, Button, Card, difficultyToBadgeVariant, statusToBadgeVariant } from './ui';

interface QuestionCardProps {
  question: Question;
  onView: (q: Question) => void;
  onEdit: (q: Question) => void;
  onDelete: (q: Question) => void;
  onCycleStatus: (q: Question) => void;
  onFilterTopic: (topic: string) => void;
  onFilterPattern: (pattern: string) => void;
  onFilterDifficulty: (diff: Question['difficulty']) => void;
}

export function QuestionCard({
  question,
  onView,
  onEdit,
  onDelete,
  onCycleStatus,
  onFilterTopic,
  onFilterPattern,
  onFilterDifficulty,
}: QuestionCardProps) {
  const review = getReviewStatus(question);

  return (
    <Card hover padding="sm" className="group flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onView(question)}
              className="text-left font-semibold text-sm sm:text-[15px] text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
            >
              {question.number ? (
                <span className="font-mono text-xs text-slate-400 mr-1.5">#{question.number}</span>
              ) : null}
              {question.title}
            </button>

            {question.url && (
              <a
                href={question.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-indigo-500 transition-colors"
                title="Open on LeetCode"
                aria-label="Open on LeetCode"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* Primary Metadata Row: Difficulty + Status + Review Due */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <Badge
              variant={difficultyToBadgeVariant(question.difficulty)}
              onClick={() => onFilterDifficulty(question.difficulty)}
              title="Filter by difficulty"
            >
              {question.difficulty}
            </Badge>

            <Badge
              variant={statusToBadgeVariant(question.status)}
              onClick={() => onCycleStatus(question)}
              icon={<CheckCircle2 className="w-3 h-3" />}
              title="Click to cycle status"
            >
              {question.status}
            </Badge>

            {(review.state === 'overdue' || review.state === 'due') && (
              <Badge
                variant={review.state === 'overdue' ? 'overdue' : 'due'}
                icon={<Clock className="w-3 h-3" />}
              >
                {review.label}
              </Badge>
            )}

            {question.approaches.length > 0 && (
              <Badge variant="neutral" icon={<Code2 className="w-3 h-3" />}>
                {question.approaches.length} {question.approaches.length === 1 ? 'solution' : 'solutions'}
              </Badge>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onEdit(question)}
            title="Edit question"
            aria-label="Edit question"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onDelete(question)}
            title="Delete question"
            aria-label="Delete question"
            className="hover:text-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Topics & Patterns Tag Rows */}
      {(question.topics.length > 0 || question.patterns.length > 0 || question.sheets.length > 0 || question.companies.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {question.topics.map((topic) => (
            <Badge
              key={`t-${topic}`}
              variant="topic"
              icon={<Tag className="w-2.5 h-2.5" />}
              onClick={() => onFilterTopic(topic)}
              title="Topic tag — click to filter"
            >
              {topic}
            </Badge>
          ))}
          {question.patterns.map((pattern) => (
            <Badge
              key={`p-${pattern}`}
              variant="pattern"
              icon={<Layers className="w-2.5 h-2.5" />}
              onClick={() => onFilterPattern(pattern)}
              title="Pattern tag — click to filter"
            >
              {pattern}
            </Badge>
          ))}
          {question.sheets.map((sheet) => (
            <Badge key={`s-${sheet}`} variant="sheet">
              {sheet}
            </Badge>
          ))}
          {question.companies.slice(0, 3).map((company) => (
            <Badge key={`c-${company}`} variant="company">
              {company}
            </Badge>
          ))}
          {question.companies.length > 3 && (
            <Badge variant="neutral">+{question.companies.length - 3}</Badge>
          )}
        </div>
      )}

      {/* Footer Meta */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <span>{question.solveQuality}</span>
          {question.timeSpentSec > 0 && <span>{formatDurationShort(question.timeSpentSec)}</span>}
          {question.reviewCount > 0 && <span>{question.reviewCount} rev</span>}
        </div>
        <span>Updated {formatRelativeDate(question.updatedAt)}</span>
      </div>
    </Card>
  );
}
