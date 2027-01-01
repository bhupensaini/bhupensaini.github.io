import { Clock, RotateCcw } from 'lucide-react';
import { DIFFICULTIES, STATUSES } from '../constants/presets';
import type { Difficulty, FilterState, SortOption } from '../types/question';
import { Badge, Button, Card, difficultyToBadgeVariant, SearchInput, Select } from './ui';

interface QuestionFiltersProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  allTopics: string[];
  allPatterns: string[];
  allCompanies: string[];
  allSheets: string[];
  matchedCount: number;
  totalCount: number;
  dueCount: number;
}

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'updated_desc', label: 'Recently Updated' },
  { value: 'created_desc', label: 'Recently Added' },
  { value: 'number_asc', label: 'Problem # (Asc)' },
  { value: 'difficulty_asc', label: 'Difficulty (Easy → Hard)' },
  { value: 'difficulty_desc', label: 'Difficulty (Hard → Easy)' },
  { value: 'review_due', label: 'Review Due First' },
  { value: 'title_asc', label: 'Title (A → Z)' },
];

export function QuestionFilters({
  filters,
  onChange,
  onReset,
  allTopics,
  allPatterns,
  allCompanies,
  allSheets,
  matchedCount,
  totalCount,
  dueCount,
}: QuestionFiltersProps) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.difficulty !== 'All' ||
    filters.status !== 'All' ||
    filters.topic !== 'All' ||
    filters.pattern !== 'All' ||
    filters.company !== 'All' ||
    filters.sheet !== 'All' ||
    filters.dueOnly;

  return (
    <Card padding="sm" className="space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
        <div className="lg:col-span-4">
          <SearchInput
            value={filters.search}
            onChange={(search) => onChange({ search })}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by topic"
            value={filters.topic}
            onChange={(e) => onChange({ topic: e.target.value })}
            options={[
              { value: 'All', label: `All Topics (${allTopics.length})` },
              ...allTopics.map((t) => ({ value: t, label: t })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by pattern"
            value={filters.pattern}
            onChange={(e) => onChange({ pattern: e.target.value })}
            options={[
              { value: 'All', label: `All Patterns (${allPatterns.length})` },
              ...allPatterns.map((p) => ({ value: p, label: p })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value as FilterState['status'] })}
            options={[
              { value: 'All', label: 'All Statuses' },
              ...STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Sort questions"
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as SortOption })}
            options={SORT_OPTIONS}
          />
        </div>
      </div>

      {/* Quick Filter Pills: Difficulty + Due + Company/Sheet + Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Difficulty:</span>
          <Badge
            variant="neutral"
            active={filters.difficulty === 'All'}
            onClick={() => onChange({ difficulty: 'All' })}
          >
            All
          </Badge>
          {DIFFICULTIES.map((diff: Difficulty) => (
            <Badge
              key={diff}
              variant={difficultyToBadgeVariant(diff)}
              active={filters.difficulty === diff}
              onClick={() => onChange({ difficulty: filters.difficulty === diff ? 'All' : diff })}
            >
              {diff}
            </Badge>
          ))}

          <span className="mx-1 text-slate-300 dark:text-slate-700">|</span>

          <Badge
            variant={filters.dueOnly ? 'overdue' : 'neutral'}
            active={filters.dueOnly}
            icon={<Clock className="w-3 h-3" />}
            onClick={() => onChange({ dueOnly: !filters.dueOnly })}
          >
            Due for Review ({dueCount})
          </Badge>

          {allSheets.length > 0 && (
            <select
              aria-label="Filter by sheet"
              value={filters.sheet}
              onChange={(e) => onChange({ sheet: e.target.value })}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="All">Sheet: All</option>
              {allSheets.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          {allCompanies.length > 0 && (
            <select
              aria-label="Filter by company"
              value={filters.company}
              onChange={(e) => onChange({ company: e.target.value })}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="All">Company: All</option>
              {allCompanies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing <strong className="text-slate-800 dark:text-slate-200">{matchedCount}</strong> of {totalCount}
          </span>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onReset}
              leftIcon={<RotateCcw className="w-3 h-3" />}
            >
              Reset
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
