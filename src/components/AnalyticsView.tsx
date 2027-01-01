import { useMemo } from 'react';
import { Award, CheckCircle2, Layers, Tag, Target } from 'lucide-react';
import type { Difficulty, LeetCodeProfileStats, Question } from '../types/question';
import { toLocalDateKey } from '../utils/format';
import { Card, ProgressBar, StatCard } from './ui';

interface AnalyticsViewProps {
  questions: Question[];
  profile: LeetCodeProfileStats | null;
  onJumpToFilter: (patch: { difficulty?: Difficulty; topic?: string; pattern?: string }) => void;
}

export function AnalyticsView({ questions, profile, onJumpToFilter }: AnalyticsViewProps) {
  const stats = useMemo(() => {
    const solved = questions.filter((q) => q.status === 'Solved').length;
    const easy = questions.filter((q) => q.difficulty === 'Easy').length;
    const medium = questions.filter((q) => q.difficulty === 'Medium').length;
    const hard = questions.filter((q) => q.difficulty === 'Hard').length;

    const topicMap = new Map<string, number>();
    const patternMap = new Map<string, number>();

    for (const q of questions) {
      q.topics.forEach((t) => topicMap.set(t, (topicMap.get(t) || 0) + 1));
      q.patterns.forEach((p) => patternMap.set(p, (patternMap.get(p) || 0) + 1));
    }

    const topTopics = Array.from(topicMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
    const topPatterns = Array.from(patternMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);

    // Last 28 days activity
    const activityMap = new Map<string, number>();
    for (const q of questions) {
      const k = toLocalDateKey(q.createdAt);
      if (k) activityMap.set(k, (activityMap.get(k) || 0) + 1);
      for (const r of q.reviewHistory) {
        const rk = toLocalDateKey(r);
        if (rk) activityMap.set(rk, (activityMap.get(rk) || 0) + 1);
      }
    }

    const days: Array<{ key: string; label: string; count: number }> = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000);
      const key = toLocalDateKey(d);
      days.push({
        key,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        count: activityMap.get(key) || 0,
      });
    }

    return { solved, easy, medium, hard, topTopics, topPatterns, days };
  }, [questions]);

  const maxTopic = stats.topTopics[0]?.[1] || 1;
  const maxPattern = stats.topPatterns[0]?.[1] || 1;

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Tracked"
          value={questions.length}
          subtext={`${stats.solved} solved`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Unique Topics"
          value={new Set(questions.flatMap((q) => q.topics)).size}
          icon={<Tag className="w-5 h-5" />}
          accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          label="Unique Patterns"
          value={new Set(questions.flatMap((q) => q.patterns)).size}
          icon={<Layers className="w-5 h-5" />}
          accentClass="bg-violet-500/12 text-violet-600 dark:text-violet-400"
        />
        <StatCard
          label={profile ? `LC @${profile.username}` : 'LC Ranking'}
          value={profile ? profile.totalSolved : '—'}
          subtext={profile?.ranking ? `#${profile.ranking.toLocaleString()}` : 'Sync to load'}
          icon={<Award className="w-5 h-5" />}
          accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Difficulty Breakdown */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-500" />
            Difficulty Breakdown
          </h2>
          <span className="text-xs text-slate-400">Click any bar to filter</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ProgressBar
            label="Easy"
            value={stats.easy}
            max={Math.max(questions.length, 1)}
            colorClass="bg-emerald-500"
            onClick={() => onJumpToFilter({ difficulty: 'Easy' })}
          />
          <ProgressBar
            label="Medium"
            value={stats.medium}
            max={Math.max(questions.length, 1)}
            colorClass="bg-amber-500"
            onClick={() => onJumpToFilter({ difficulty: 'Medium' })}
          />
          <ProgressBar
            label="Hard"
            value={stats.hard}
            max={Math.max(questions.length, 1)}
            colorClass="bg-rose-500"
            onClick={() => onJumpToFilter({ difficulty: 'Hard' })}
          />
        </div>
      </Card>

      {/* Topics & Patterns Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card padding="lg" className="space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-indigo-500" />
            Top Topics
          </h2>
          {stats.topTopics.length === 0 ? (
            <p className="text-xs text-slate-400">Add or sync questions with topic tags to see analytics.</p>
          ) : (
            <div className="space-y-3">
              {stats.topTopics.map(([topic, count]) => (
                <ProgressBar
                  key={topic}
                  label={topic}
                  value={count}
                  max={maxTopic}
                  rightText={`${count}`}
                  colorClass="bg-indigo-500"
                  onClick={() => onJumpToFilter({ topic })}
                />
              ))}
            </div>
          )}
        </Card>

        <Card padding="lg" className="space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-500" />
            Top Patterns
          </h2>
          {stats.topPatterns.length === 0 ? (
            <p className="text-xs text-slate-400">Tag questions with patterns (e.g. Two Pointers, Sliding Window) to see mastery.</p>
          ) : (
            <div className="space-y-3">
              {stats.topPatterns.map(([pattern, count]) => (
                <ProgressBar
                  key={pattern}
                  label={pattern}
                  value={count}
                  max={maxPattern}
                  rightText={`${count}`}
                  colorClass="bg-violet-500"
                  onClick={() => onJumpToFilter({ pattern })}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 28-Day Activity */}
      <Card padding="lg" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Last 28 Days Activity</h2>
          <span className="text-[11px] text-slate-400">Solves + Reviews</span>
        </div>
        <div className="grid grid-cols-14 sm:grid-cols-28 gap-1.5">
          {stats.days.map((d) => {
            const cls =
              d.count === 0
                ? 'bg-slate-100 dark:bg-slate-800'
                : d.count === 1
                  ? 'bg-emerald-300 dark:bg-emerald-800'
                  : d.count === 2
                    ? 'bg-emerald-400 dark:bg-emerald-600'
                    : 'bg-emerald-500 dark:bg-emerald-400';
            return (
              <div
                key={d.key}
                title={`${d.label}: ${d.count} ${d.count === 1 ? 'activity' : 'activities'}`}
                className={`aspect-square rounded-md ${cls} transition-transform hover:scale-110`}
              />
            );
          })}
        </div>
      </Card>
    </div>
  );
}
