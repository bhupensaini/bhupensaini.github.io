import { useMemo, useState } from 'react';
import { ArrowRight, Layers, Tag, Target } from 'lucide-react';
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ProgressBar,
  StackedProgressBar,
  StatCard,
  Tabs,
} from '@/components/ui';
import { COMMON_PATTERNS } from '@/data/taxonomy';
import type { Question } from '@/types/question';

interface TaxonomyViewProps {
  questions: Question[];
  onFilterByPattern: (pattern: string) => void;
  onFilterByTopic: (topic: string) => void;
}

interface BucketStats {
  name: string;
  total: number;
  easy: number;
  medium: number;
  hard: number;
  needsRevision: number;
  avgConfidence: number;
  description?: string;
}

function buildBuckets(
  questions: Question[],
  getter: (q: Question) => string[],
  metaMap?: Map<string, string>
): BucketStats[] {
  const map = new Map<string, { items: Question[]; confSum: number }>();

  for (const q of questions) {
    for (const tag of getter(q)) {
      const existing = map.get(tag) ?? { items: [], confSum: 0 };
      existing.items.push(q);
      existing.confSum += q.confidence;
      map.set(tag, existing);
    }
  }

  return Array.from(map.entries())
    .map(([name, data]) => ({
      name,
      total: data.items.length,
      easy: data.items.filter((i) => i.difficulty === 'Easy').length,
      medium: data.items.filter((i) => i.difficulty === 'Medium').length,
      hard: data.items.filter((i) => i.difficulty === 'Hard').length,
      needsRevision: data.items.filter((i) => i.status === 'Needs Revision').length,
      avgConfidence: Number((data.confSum / data.items.length).toFixed(1)),
      description: metaMap?.get(name),
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export function TaxonomyView({
  questions,
  onFilterByPattern,
  onFilterByTopic,
}: TaxonomyViewProps) {
  const [tab, setTab] = useState<'patterns' | 'topics'>('patterns');

  const patternMetaMap = useMemo(
    () => new Map(COMMON_PATTERNS.map((p) => [p.name, p.description])),
    []
  );

  const patternBuckets = useMemo(
    () => buildBuckets(questions, (q) => q.patterns, patternMetaMap),
    [questions, patternMetaMap]
  );

  const topicBuckets = useMemo(
    () => buildBuckets(questions, (q) => q.topics),
    [questions]
  );

  const untouchedPatterns = useMemo(() => {
    const seen = new Set(patternBuckets.map((b) => b.name.toLowerCase()));
    return COMMON_PATTERNS.filter((p) => !seen.has(p.name.toLowerCase()));
  }, [patternBuckets]);

  const maxBucketTotal = useMemo(() => {
    const active = tab === 'patterns' ? patternBuckets : topicBuckets;
    return active.reduce((max, b) => Math.max(max, b.total), 1);
  }, [tab, patternBuckets, topicBuckets]);

  const activeBuckets = tab === 'patterns' ? patternBuckets : topicBuckets;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Patterns Covered"
          value={`${patternBuckets.length} / ${COMMON_PATTERNS.length}`}
          icon={<Layers className="h-4 w-4" />}
          footer={
            <ProgressBar
              value={patternBuckets.length}
              max={COMMON_PATTERNS.length}
              variant="accent"
            />
          }
        />
        <StatCard
          label="Unique Topics"
          value={topicBuckets.length}
          subtitle="Click any topic card to filter questions"
          icon={<Tag className="h-4 w-4" />}
        />
        <StatCard
          label="Weakest Covered Pattern"
          value={
            patternBuckets.length > 0
              ? [...patternBuckets].sort((a, b) => a.avgConfidence - b.avgConfidence)[0].name
              : '—'
          }
          subtitle={
            patternBuckets.length > 0
              ? `Avg confidence ${[...patternBuckets].sort((a, b) => a.avgConfidence - b.avgConfidence)[0].avgConfidence}/5`
              : 'Add tagged problems to track mastery'
          }
          icon={<Target className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'patterns',
              label: 'Patterns',
              icon: <Layers className="h-3.5 w-3.5" />,
              badge: patternBuckets.length,
            },
            {
              value: 'topics',
              label: 'Topics',
              icon: <Tag className="h-3.5 w-3.5" />,
              badge: topicBuckets.length,
            },
          ]}
        />
        <p className="text-xs text-[var(--text-muted)]">
          Click any card to inspect matching problems
        </p>
      </div>

      {activeBuckets.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title={`No ${tab} tagged yet`}
          description="Add questions or sync your LeetCode account to automatically group problems by topic and DSA pattern."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeBuckets.map((bucket) => (
            <Card
              key={bucket.name}
              interactive
              onClick={() =>
                tab === 'patterns'
                  ? onFilterByPattern(bucket.name)
                  : onFilterByTopic(bucket.name)
              }
              className="flex flex-col justify-between gap-3 group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors flex items-center gap-1.5">
                      <span className="truncate">{bucket.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                    </h3>
                    {bucket.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                        {bucket.description}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-lg font-semibold text-[var(--text-primary)] shrink-0">
                    {bucket.total}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <StackedProgressBar
                  total={maxBucketTotal}
                  segments={[
                    { value: bucket.easy, colorClass: 'bg-emerald-500', label: 'Easy' },
                    { value: bucket.medium, colorClass: 'bg-amber-500', label: 'Medium' },
                    { value: bucket.hard, colorClass: 'bg-rose-500', label: 'Hard' },
                  ]}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 font-mono">
                    <span className="text-emerald-500">{bucket.easy}E</span>
                    <span className="text-amber-500">{bucket.medium}M</span>
                    <span className="text-rose-500">{bucket.hard}H</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {bucket.needsRevision > 0 && (
                      <Badge variant="warning">{bucket.needsRevision} rev</Badge>
                    )}
                    <span className="text-[var(--text-muted)] font-mono">
                      conf {bucket.avgConfidence}/5
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'patterns' && untouchedPatterns.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Patterns Not Yet Practiced</CardTitle>
              <CardDescription>
                Core interview patterns with zero questions tagged in your library.
              </CardDescription>
            </div>
            <Badge variant="default">{untouchedPatterns.length}</Badge>
          </CardHeader>
          <div className="flex flex-wrap gap-1.5">
            {untouchedPatterns.map((p) => (
              <Badge key={p.name} variant="default" size="md" title={p.description}>
                {p.name}
              </Badge>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
