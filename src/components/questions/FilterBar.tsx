import { useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select, difficultyToBadgeVariant } from '@/components/ui';
import type { Difficulty, FilterState, QuestionStatus } from '@/types/question';

export type ViewMode = 'table' | 'cards';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  availableTopics: Array<{ name: string; count: number }>;
  availablePatterns: Array<{ name: string; count: number }>;
  filteredCount: number;
  totalCount: number;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
const STATUSES: QuestionStatus[] = ['Solved', 'Needs Revision', 'Attempted'];

export function FilterBar({
  filters,
  onChange,
  onReset,
  availableTopics,
  availablePatterns,
  filteredCount,
  totalCount,
  viewMode,
  onChangeViewMode,
}: FilterBarProps) {
  const [showTagDrawer, setShowTagDrawer] = useState(false);

  const toggleItem = <T extends string>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const activeFilterCount =
    (filters.search.trim() ? 1 : 0) +
    filters.difficulties.length +
    filters.statuses.length +
    filters.topics.length +
    filters.patterns.length +
    (filters.starredOnly ? 1 : 0);

  return (
    <Card padding="sm" className="space-y-3">
      {/* Row 1: Search + Sort + View Mode */}
      <div className="flex flex-col lg:flex-row gap-2.5 lg:items-center">
        <div className="flex-1">
          <Input
            placeholder="Search by title, #ID, topic, pattern, or notes..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            leftIcon={<Search className="h-4 w-4" />}
            rightElement={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, search: '' })}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null
            }
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Select
            value={filters.sortBy}
            onChange={(sortBy) => onChange({ ...filters, sortBy })}
            containerClassName="w-40 shrink-0"
            options={[
              { label: 'Sort: Recent', value: 'recent' },
              { label: 'Sort: #ID', value: 'frontendId' },
              { label: 'Sort: Difficulty', value: 'difficulty' },
              { label: 'Sort: Title', value: 'title' },
              { label: 'Sort: Confidence', value: 'confidence' },
            ]}
          />
          <Button
            variant="secondary"
            size="icon"
            onClick={() =>
              onChange({ ...filters, sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' })
            }
            title={`Direction: ${filters.sortDir === 'asc' ? 'Ascending' : 'Descending'}`}
            aria-label="Toggle sort direction"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
          </Button>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="icon"
              onClick={() => onChangeViewMode('table')}
              aria-label="Table view"
              title="Table view"
              className="h-7 w-7"
            >
              <List className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
              size="icon"
              onClick={() => onChangeViewMode('cards')}
              aria-label="Card grid view"
              title="Card grid view"
              className="h-7 w-7"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Row 2: Difficulty, Status, Starred, and Tag filter toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTIES.map((diff) => {
            const active = filters.difficulties.includes(diff);
            return (
              <Badge
                key={diff}
                variant={active ? difficultyToBadgeVariant(diff) : 'default'}
                dot
                size="md"
                active={active}
                onClick={() =>
                  onChange({ ...filters, difficulties: toggleItem(filters.difficulties, diff) })
                }
              >
                {diff}
              </Badge>
            );
          })}

          <span className="h-4 w-px bg-[var(--border-subtle)] mx-1 hidden sm:inline-block" />

          {STATUSES.map((status) => {
            const active = filters.statuses.includes(status);
            return (
              <Badge
                key={status}
                variant={
                  active
                    ? status === 'Solved'
                      ? 'success'
                      : status === 'Needs Revision'
                        ? 'warning'
                        : 'info'
                    : 'default'
                }
                size="md"
                active={active}
                onClick={() =>
                  onChange({ ...filters, statuses: toggleItem(filters.statuses, status) })
                }
              >
                {status}
              </Badge>
            );
          })}

          <Badge
            variant={filters.starredOnly ? 'warning' : 'default'}
            size="md"
            active={filters.starredOnly}
            icon={<Star className={filters.starredOnly ? 'h-3 w-3 fill-current' : 'h-3 w-3'} />}
            onClick={() => onChange({ ...filters, starredOnly: !filters.starredOnly })}
          >
            Starred
          </Badge>

          <Button
            variant={showTagDrawer ? 'primary' : 'ghost'}
            size="sm"
            leftIcon={<Tag className="h-3.5 w-3.5" />}
            rightIcon={
              showTagDrawer ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )
            }
            onClick={() => setShowTagDrawer((prev) => !prev)}
          >
            Tags
            {filters.topics.length + filters.patterns.length > 0 && (
              <span className="ml-0.5 font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
                {filters.topics.length + filters.patterns.length}
              </span>
            )}
          </Button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono">
            {filteredCount} / {totalCount}
          </span>
          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3 w-3" />}
              onClick={onReset}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Selected Topic/Pattern pills when drawer is collapsed */}
      {!showTagDrawer && (filters.topics.length > 0 || filters.patterns.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <span className="text-[11px] font-medium text-[var(--text-muted)] mr-1">Active tags:</span>
          {filters.patterns.map((pattern) => (
            <Badge
              key={`p-${pattern}`}
              variant="pattern"
              onRemove={() =>
                onChange({ ...filters, patterns: filters.patterns.filter((p) => p !== pattern) })
              }
            >
              {pattern}
            </Badge>
          ))}
          {filters.topics.map((topic) => (
            <Badge
              key={`t-${topic}`}
              variant="topic"
              onRemove={() =>
                onChange({ ...filters, topics: filters.topics.filter((t) => t !== topic) })
              }
            >
              {topic}
            </Badge>
          ))}
        </div>
      )}

      {/* Expandable Patterns & Topics filter drawer */}
      {showTagDrawer && (
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Patterns
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availablePatterns.map(({ name, count }) => {
                const active = filters.patterns.includes(name);
                return (
                  <Badge
                    key={name}
                    variant={active ? 'pattern' : 'default'}
                    active={active}
                    onClick={() =>
                      onChange({ ...filters, patterns: toggleItem(filters.patterns, name) })
                    }
                  >
                    {name}
                    <span className="ml-1.5 opacity-70 font-mono text-[10px]">{count}</span>
                  </Badge>
                );
              })}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Topics
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableTopics.map(({ name, count }) => {
                const active = filters.topics.includes(name);
                return (
                  <Badge
                    key={name}
                    variant={active ? 'topic' : 'default'}
                    active={active}
                    onClick={() =>
                      onChange({ ...filters, topics: toggleItem(filters.topics, name) })
                    }
                  >
                    {name}
                    <span className="ml-1.5 opacity-70 font-mono text-[10px]">{count}</span>
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
