import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  ProgressBar,
  StatCard,
  Textarea,
  difficultyToBadgeVariant,
} from '@/components/ui';
import {
  DEFAULT_USERNAME,
  fetchQuestionBySlug,
  getLeetCodeProxyUrl,
  setCustomProxyUrl,
  syncAllSolvedWithSession,
  syncLeetCodeAccount,
  type SyncProgress,
} from '@/services/leetcodeSync';
import {
  clearGistConfig,
  loadGistConfig,
  pullFromGist,
  pushToGist,
  saveGistConfig,
} from '@/services/gistSync';
import {
  parseImportedQuestionsJson,
  serializeQuestionsToCsv,
  serializeQuestionsToJson,
} from '@/services/storage';
import { downloadTextFile, formatRelativeDate, parseLeetCodeSlug } from '@/lib/utils';
import type { LeetCodeUserProfile, Question } from '@/types/question';

interface SyncViewProps {
  questions: Question[];
  profile: LeetCodeUserProfile | null;
  onSyncComplete: (profile: LeetCodeUserProfile, syncedQuestions: Question[]) => {
    added: number;
    updated: number;
  };
  onBulkAddQuestions: (items: Question[]) => { added: number; updated: number };
  onRequestClearAll: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void;
}

export function SyncView({
  questions,
  profile,
  onSyncComplete,
  onBulkAddQuestions,
  onRequestClearAll,
  onNotify,
}: SyncViewProps) {
  const [username] = useState(DEFAULT_USERNAME);
  const [sessionCookie, setSessionCookie] = useState('');
  const [proxyUrl, setProxyUrl] = useState(() => {
    const current = getLeetCodeProxyUrl();
    return current === '/api/leetcode' ? '' : current;
  });
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lastPreview, setLastPreview] = useState<Question[]>([]);

  // Bulk import slugs
  const [slugText, setSlugText] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);

  // GitHub Gist cross-device sync
  const [gistToken, setGistToken] = useState(() => loadGistConfig().token);
  const [gistId, setGistId] = useState(() => loadGistConfig().gistId);
  const [gistBusy, setGistBusy] = useState<'push' | 'pull' | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGistPush = async () => {
    setGistBusy('push');
    try {
      const res = await pushToGist(gistToken, gistId, questions, profile);
      setGistId(res.gistId);
      onNotify(
        'success',
        'Synced to GitHub Gist',
        `Saved ${questions.length} questions to private gist ${res.gistId.slice(0, 8)}...`
      );
    } catch (err) {
      onNotify('error', 'Gist push failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setGistBusy(null);
    }
  };

  const handleGistPull = async () => {
    setGistBusy('pull');
    try {
      const payload = await pullFromGist(gistToken, gistId);
      const { added, updated } = onBulkAddQuestions(payload.questions);
      onNotify(
        'success',
        'Pulled from GitHub Gist',
        `${added} new added, ${updated} merged from your private gist.`
      );
    } catch (err) {
      onNotify('error', 'Gist pull failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setGistBusy(null);
    }
  };

  const handleFullSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionCookie.trim()) {
      setError('Paste your LEETCODE_SESSION cookie to fetch all solved questions.');
      return;
    }
    setSyncing(true);
    setError(null);
    setWarning(null);
    setProgress({ stage: 'profile', message: `Starting full sync for @${username}...` });

    try {
      const result = await syncAllSolvedWithSession(username, sessionCookie, setProgress);
      setLastPreview(result.questions.slice(0, 25));
      const { added, updated } = onSyncComplete(result.profile, result.questions);
      onNotify(
        'success',
        `Synced all ${result.questions.length} solved questions`,
        `${added} new added, ${updated} updated for @${result.profile.username}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Full sync failed.';
      setError(msg);
      setProgress(null);
      onNotify('error', 'Full sync failed', msg);
    } finally {
      setSyncing(false);
    }
  };

  const handlePublicSync = async () => {
    setSyncing(true);
    setError(null);
    setWarning(null);
    setProgress({ stage: 'profile', message: `Starting quick sync for @${username}...` });

    try {
      const result = await syncLeetCodeAccount(username, setProgress);
      setLastPreview(result.questions);
      if (result.warning) setWarning(result.warning);

      const { added, updated } = onSyncComplete(result.profile, result.questions);
      onNotify(
        'success',
        `Synced @${result.profile.username}`,
        `${added} new added, ${updated} updated (20 most recent accepted submissions).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.';
      setError(msg);
      setProgress(null);
      onNotify('error', 'LeetCode sync failed', msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleBulkImportSlugs = async () => {
    const rawTokens = slugText
      .split(/[\n,;]+/)
      .map((s) => parseLeetCodeSlug(s))
      .filter((s): s is string => Boolean(s));

    const uniqueSlugs = Array.from(new Set(rawTokens));
    if (uniqueSlugs.length === 0) {
      onNotify('warning', 'No valid slugs found', 'Paste LeetCode URLs or problem slugs, one per line.');
      return;
    }

    setBulkLoading(true);
    setBulkProgress({ done: 0, total: uniqueSlugs.length });

    const fetched: Question[] = [];
    let failed = 0;

    for (let i = 0; i < uniqueSlugs.length; i++) {
      const slug = uniqueSlugs[i];
      try {
        const meta = await fetchQuestionBySlug(slug);
        fetched.push({
          id: `lc-${meta.slug}`,
          frontendId: meta.frontendId,
          title: meta.title,
          slug: meta.slug,
          url: meta.url,
          difficulty: meta.difficulty,
          status: 'Solved',
          topics: meta.topics,
          patterns: meta.patterns,
          confidence: 3,
          solvedAt: new Date().toISOString(),
          lastSyncedAt: new Date().toISOString(),
          source: 'leetcode',
          acceptanceRate: meta.acceptanceRate,
        });
      } catch {
        failed++;
      }
      setBulkProgress({ done: i + 1, total: uniqueSlugs.length });
    }

    setBulkLoading(false);
    if (fetched.length > 0) {
      const { added, updated } = onBulkAddQuestions(fetched);
      setSlugText('');
      onNotify(
        'success',
        `Imported ${fetched.length} problems`,
        `${added} new added, ${updated} updated${failed > 0 ? `, ${failed} failed` : ''}.`
      );
    } else {
      onNotify('error', 'Bulk import failed', 'Could not resolve any of the provided slugs.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedQuestionsJson(text);
      if (parsed.length === 0) {
        onNotify('warning', 'Empty import file', 'No valid questions found in the selected JSON file.');
      } else {
        const { added, updated } = onBulkAddQuestions(parsed);
        onNotify('success', `Imported JSON backup`, `${added} new added, ${updated} merged.`);
      }
    } catch {
      onNotify('error', 'Invalid JSON file', 'Please select a valid LeetTrack JSON export.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Main LeetCode Sync card */}
      <Card padding="lg">
        <CardHeader className="mb-4">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-[var(--accent-text)]" />
              Sync My LeetCode Account (@{username})
            </CardTitle>
            <CardDescription className="mt-1 leading-relaxed max-w-2xl">
              LeetCode&apos;s public API only exposes your <strong>20 most recent</strong> accepted
              submissions. To pull <strong>all</strong> of your solved questions (with difficulty,
              topics, and inferred patterns), paste your own <code>LEETCODE_SESSION</code> cookie
              below. It is forwarded strictly through your local Vite proxy to{' '}
              <code>leetcode.com</code> and is <strong>never saved</strong> to localStorage.
            </CardDescription>
          </div>
          <Badge variant="success" dot size="md">
            @{username}
          </Badge>
        </CardHeader>

        <form onSubmit={(e) => void handleFullSync(e)} className="space-y-3 max-w-2xl">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              type="password"
              placeholder="Paste LEETCODE_SESSION cookie for full sync..."
              value={sessionCookie}
              onChange={(e) => setSessionCookie(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
            />
            <Button
              type="submit"
              variant="primary"
              loading={syncing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              className="shrink-0"
            >
              {syncing ? 'Syncing...' : 'Sync All Solved'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={syncing}
              onClick={() => void handlePublicSync()}
              className="shrink-0"
            >
              Quick Sync (20)
            </Button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            How to get it: Open <strong>leetcode.com</strong> (logged in) &rarr; press{' '}
            <code>F12</code> &rarr; <strong>Application</strong> &rarr; <strong>Cookies</strong>{' '}
            &rarr; <code>https://leetcode.com</code> &rarr; copy the value of{' '}
            <code>LEETCODE_SESSION</code>.
          </p>
          <Input
            label="Proxy URL (required on GitHub Pages, optional locally)"
            placeholder="https://leettrack-proxy.<your-subdomain>.workers.dev"
            value={proxyUrl}
            onChange={(e) => {
              const next = e.target.value;
              setProxyUrl(next);
              setCustomProxyUrl(next);
            }}
            hint="Deploy cloudflare-worker/worker.js to Cloudflare Workers (free) and paste the URL here."
          />
        </form>

        {progress && (
          <div className="mt-4 max-w-xl space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                {progress.stage === 'done' && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                )}
                {progress.message}
              </span>
              {progress.total !== undefined && progress.completed !== undefined && (
                <span className="font-mono text-[var(--text-muted)]">
                  {progress.completed}/{progress.total}
                </span>
              )}
            </div>
            {progress.total !== undefined && progress.total > 0 && (
              <ProgressBar
                value={progress.completed ?? 0}
                max={progress.total}
                variant={progress.stage === 'done' ? 'easy' : 'accent'}
              />
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-400 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {warning && (
          <div className="mt-4 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-400 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{warning}</span>
          </div>
        )}
      </Card>

      {/* Connected Profile Overview */}
      {profile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="LeetCode Profile"
            value={`@${profile.username}`}
            subtitle={
              <span className="inline-flex items-center gap-2">
                {profile.ranking ? `Rank #${profile.ranking.toLocaleString()}` : 'Public profile'}
                <span>&middot;</span>
                <span>Synced {formatRelativeDate(profile.lastSyncedAt)}</span>
              </span>
            }
            icon={<User className="h-4 w-4" />}
          />
          <StatCard
            label="Total Solved on LeetCode"
            value={profile.totalSolved}
            subtitle={`${questions.length} stored locally`}
            footer={
              <ProgressBar
                value={questions.length}
                max={Math.max(profile.totalSolved, 1)}
                variant="accent"
              />
            }
          />
          <StatCard
            label="Easy / Medium"
            value={`${profile.easySolved} / ${profile.mediumSolved}`}
            subtitle="From synced LeetCode stats"
            accentClassName="text-emerald-400"
          />
          <StatCard
            label="Hard Solved"
            value={profile.hardSolved}
            subtitle={
              <a
                href={`https://leetcode.com/u/${profile.username}/`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline"
              >
                Open profile <ExternalLink className="h-3 w-3" />
              </a>
            }
            accentClassName="text-rose-400"
          />
        </div>
      )}

      {/* Recently synced items preview */}
      {lastPreview.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Latest Synced Submissions</CardTitle>
              <CardDescription>
                Merged into your local library with inferred patterns and topic tags.
              </CardDescription>
            </div>
            <Badge variant="success">{lastPreview.length} synced</Badge>
          </CardHeader>
          <div className="divide-y divide-[var(--border-subtle)] max-h-72 overflow-y-auto">
            {lastPreview.map((item) => (
              <div
                key={item.slug}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.frontendId && (
                    <span className="font-mono text-[var(--text-muted)]">#{item.frontendId}</span>
                  )}
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {item.title}
                  </span>
                  <Badge variant={difficultyToBadgeVariant(item.difficulty)} dot>
                    {item.difficulty}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {item.patterns.map((p) => (
                    <Badge key={p} variant="pattern">
                      {p}
                    </Badge>
                  ))}
                  {item.topics.slice(0, 2).map((t) => (
                    <Badge key={t} variant="topic">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Cross-Device Sync via Private GitHub Gist */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-[var(--accent-text)]" />
              Cross-Device Sync (Private GitHub Gist)
            </CardTitle>
            <CardDescription className="mt-1 leading-relaxed max-w-2xl">
              Sync your questions, notes, code snippets, confidence scores, and revision states across
              devices using a private GitHub Gist. Create a fine-grained or classic token with the{' '}
              <code>gist</code> scope. Leave Gist ID blank on your first push to auto-create one.
            </CardDescription>
          </div>
          {gistId && <Badge variant="info">Gist linked</Badge>}
        </CardHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
          <Input
            label="GitHub Token (gist scope)"
            type="password"
            placeholder="ghp_..."
            value={gistToken}
            onChange={(e) => {
              const next = e.target.value;
              setGistToken(next);
              saveGistConfig({ token: next, gistId });
            }}
          />
          <Input
            label="Gist ID (auto-filled on first push)"
            placeholder="Leave blank to create a new private gist"
            value={gistId}
            onChange={(e) => {
              const next = e.target.value;
              setGistId(next);
              saveGistConfig({ token: gistToken, gistId: next });
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            loading={gistBusy === 'push'}
            disabled={gistBusy !== null || !gistToken.trim()}
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => void handleGistPush()}
          >
            Push to Gist
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={gistBusy === 'pull'}
            disabled={gistBusy !== null || !gistToken.trim() || !gistId.trim()}
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => void handleGistPull()}
          >
            Pull from Gist
          </Button>
          {(gistToken || gistId) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearGistConfig();
                setGistToken('');
                setGistId('');
                onNotify('info', 'Gist credentials cleared', 'Removed token and Gist ID from this browser.');
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </Card>

      {/* Secondary tools: Bulk Slug Import + Backup / Export */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Bulk Import by URL or Slug</CardTitle>
              <CardDescription>
                Import older solved problems beyond LeetCode&apos;s public 20-submission cap. Paste
                problem URLs or slugs separated by newlines or commas.
              </CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-3">
            <Textarea
              rows={5}
              className="font-mono text-xs"
              placeholder={'two-sum\nhttps://leetcode.com/problems/lru-cache/\nbest-time-to-buy-and-sell-stock'}
              value={slugText}
              onChange={(e) => setSlugText(e.target.value)}
            />
            {bulkProgress && (
              <ProgressBar
                value={bulkProgress.done}
                max={bulkProgress.total}
                label="Fetching problem metadata"
                showCount
              />
            )}
            <Button
              variant="secondary"
              loading={bulkLoading}
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() => void handleBulkImportSlugs()}
              disabled={!slugText.trim()}
            >
              Fetch &amp; Import
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div>
            <CardHeader>
              <div>
                <CardTitle>Backup, Export &amp; Data</CardTitle>
                <CardDescription>
                  All questions are saved automatically in your browser&apos;s local storage. Export
                  anytime as JSON or CSV.
                </CardDescription>
              </div>
              <Database className="h-4 w-4 text-[var(--text-muted)]" />
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={() => {
                  downloadTextFile(
                    `leettrack-backup-${new Date().toISOString().slice(0, 10)}.json`,
                    serializeQuestionsToJson(questions),
                    'application/json'
                  );
                  onNotify('success', 'Exported JSON backup', `${questions.length} questions saved.`);
                }}
              >
                Export JSON
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={() => {
                  downloadTextFile(
                    `leettrack-questions-${new Date().toISOString().slice(0, 10)}.csv`,
                    serializeQuestionsToCsv(questions),
                    'text/csv'
                  );
                  onNotify('success', 'Exported CSV', `${questions.length} rows saved.`);
                }}
              >
                Export CSV
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => fileInputRef.current?.click()}
              >
                Import JSON
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleFileImport(e)}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)] font-mono">
              {questions.length} questions stored locally
            </span>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={onRequestClearAll}
              disabled={questions.length === 0}
              className="text-rose-500 hover:text-rose-400"
            >
              Clear All
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
