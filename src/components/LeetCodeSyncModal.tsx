import { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Copy, ExternalLink, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { STORAGE_KEYS } from '../constants/presets';
import {
  generateBookmarkletCode,
  syncRecentFromLeetCode,
  type EndpointMode,
} from '../services/leetcodeApi';
import { isGistConnected } from '../services/gistApi';
import { normalizeQuestion } from '../services/storage';
import type { GistConfig, LeetCodeSyncResult, Question } from '../types/question';
import { Badge, Button, Input, Modal, Select, Tabs, TextArea, useToast } from './ui';

interface LeetCodeSyncModalProps {
  open: boolean;
  onClose: () => void;
  questions: Question[];
  gistConfig: GistConfig;
  onSyncedQuestions: (next: Question[], result: LeetCodeSyncResult) => void;
  onImportJsonList: (items: Question[]) => void;
}

type SyncTab = 'quick' | 'bookmarklet' | 'json';

export function LeetCodeSyncModal({
  open,
  onClose,
  questions,
  gistConfig,
  onSyncedQuestions,
  onImportJsonList,
}: LeetCodeSyncModalProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<SyncTab>('quick');
  const [username, setUsername] = useState(() => localStorage.getItem(STORAGE_KEYS.lcUsername) || '');
  const [endpointMode, setEndpointMode] = useState<EndpointMode>(
    () => (localStorage.getItem(STORAGE_KEYS.lcEndpoint) as EndpointMode) || 'auto',
  );
  const [customUrl, setCustomUrl] = useState(() => localStorage.getItem(STORAGE_KEYS.lcCustomUrl) || '');
  const [enrichDetails, setEnrichDetails] = useState(() => localStorage.getItem(STORAGE_KEYS.lcEnrich) !== 'false');
  const [bmMode, setBmMode] = useState<'gist' | 'local'>(() => (isGistConnected(gistConfig) ? 'gist' : 'local'));

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<LeetCodeSyncResult | null>(null);
  const [rawJson, setRawJson] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setProgress('');
      setResult(null);
      setBmMode(isGistConnected(gistConfig) ? 'gist' : 'local');
    }
  }, [open, gistConfig]);

  const gistConnected = isGistConnected(gistConfig);
  const bookmarkletHref = generateBookmarkletCode(bmMode === 'gist' && gistConnected ? 'gist' : 'local', gistConfig);

  const handleQuickSync = async () => {
    if (!username.trim()) {
      setError('Please enter your LeetCode username.');
      return;
    }
    localStorage.setItem(STORAGE_KEYS.lcUsername, username.trim());
    localStorage.setItem(STORAGE_KEYS.lcEndpoint, endpointMode);
    localStorage.setItem(STORAGE_KEYS.lcEnrich, String(enrichDetails));
    if (customUrl.trim()) localStorage.setItem(STORAGE_KEYS.lcCustomUrl, customUrl.trim());

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { questions: next, result: syncRes } = await syncRecentFromLeetCode({
        username: username.trim(),
        endpointMode,
        customUrl,
        enrichDetails,
        existingQuestions: questions,
        onProgress: setProgress,
      });
      setResult(syncRes);
      onSyncedQuestions(next, syncRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setLoading(false);
      setProgress('');
    }
  };

  const handlePasteImport = () => {
    if (!rawJson.trim()) {
      showToast('Paste JSON exported from LeetCode bookmarklet first.', 'error');
      return;
    }
    try {
      const parsed = JSON.parse(rawJson);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.questions) ? parsed.questions : [];
      if (list.length === 0) throw new Error('No question array found');
      const normalized = list.map((item: Record<string, unknown>) => normalizeQuestion(item));
      onImportJsonList(normalized);
      setRawJson('');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid JSON', 'error');
    }
  };

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletHref);
      showToast('Bookmarklet code copied! Paste it as a bookmark URL.');
    } catch {
      showToast('Could not copy bookmarklet code', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sync from LeetCode Account"
      subtitle="Pull solved questions and auto-tag difficulty, topics & patterns"
      icon={<RefreshCw className="w-4 h-4" />}
      maxWidth="xl"
    >
      <div className="space-y-4">
        <Tabs
          fullWidth
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'quick', label: 'Quick Sync', icon: <RefreshCw className="w-3.5 h-3.5" /> },
            { id: 'bookmarklet', label: 'Full History', icon: <Bookmark className="w-3.5 h-3.5" /> },
            { id: 'json', label: 'Paste JSON', icon: <Upload className="w-3.5 h-3.5" /> },
          ]}
        />

        {tab === 'quick' && (
          <div className="space-y-4">
            <Input
              label="LeetCode Username"
              placeholder="e.g. bhupensaini"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleQuickSync();
              }}
            />

            <Select
              label="Proxy Endpoint"
              value={endpointMode}
              onChange={(e) => setEndpointMode(e.target.value as EndpointMode)}
              options={[
                { value: 'auto', label: 'Auto Fallback (alfa-leetcode-api → faisalshohag)' },
                { value: 'alfa', label: 'alfa-leetcode-api.onrender.com' },
                { value: 'faisal', label: 'leetcode-api-faisalshohag.vercel.app' },
                { value: 'custom', label: 'Custom Endpoint ({username})' },
              ]}
            />

            {endpointMode === 'custom' && (
              <Input
                label="Custom Endpoint URL"
                placeholder="https://my-worker.workers.dev/{username}/acSubmission"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
              />
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={enrichDetails}
                onChange={(e) => setEnrichDetails(e.target.checked)}
                className="mt-0.5 accent-indigo-600 rounded"
              />
              <div className="text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-violet-500" />
                  Auto-fetch difficulty, topics &amp; infer patterns
                </div>
                <p className="text-slate-500 dark:text-slate-400">
                  Enriches up to 12 synced problems per run with official LeetCode topic tags and detected patterns.
                </p>
              </div>
            </label>

            <Button
              variant="primary"
              className="w-full"
              loading={loading}
              onClick={handleQuickSync}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              {loading ? progress || 'Syncing...' : 'Sync Recent Solved'}
            </Button>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-300 space-y-1">
                <p className="font-semibold">Sync failed</p>
                <p>{error}</p>
              </div>
            )}

            {result && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Added {result.added} · Updated {result.updated} · Skipped {result.skipped}
                </div>

                {result.profile && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="neutral">Total LC Solved: {result.profile.totalSolved}</Badge>
                    <Badge variant="easy">Easy: {result.profile.easySolved}</Badge>
                    <Badge variant="medium">Medium: {result.profile.mediumSolved}</Badge>
                    <Badge variant="hard">Hard: {result.profile.hardSolved}</Badge>
                  </div>
                )}

                {result.addedTitles.length > 0 && (
                  <ul className="list-disc list-inside max-h-28 overflow-y-auto space-y-0.5 text-[11px]">
                    {result.addedTitles.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'bookmarklet' && (
          <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed">
              Public APIs only expose your last ~20 submissions. This bookmarklet runs directly while you&apos;re
              logged into <strong>leetcode.com</strong> and fetches <strong>every solved problem</strong> with its
              exact problem #, difficulty, and official topic tags.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="bm-mode"
                  checked={bmMode === 'local'}
                  onChange={() => setBmMode('local')}
                  className="accent-indigo-600"
                />
                <span>Download JSON</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="bm-mode"
                  checked={bmMode === 'gist'}
                  disabled={!gistConnected}
                  onChange={() => setBmMode('gist')}
                  className="accent-indigo-600"
                />
                <span className={!gistConnected ? 'opacity-50' : ''}>Push to Gist</span>
              </label>
            </div>

            {!gistConnected && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Connect a private GitHub Gist first to enable direct one-click cloud syncing from LeetCode.
              </p>
            )}

            <div className="p-4 rounded-xl bg-indigo-500/8 border border-indigo-500/20 flex flex-col items-center gap-3 text-center">
              <a
                href={bookmarkletHref}
                onClick={(e) => {
                  e.preventDefault();
                  showToast('Drag this button to your bookmarks bar, then click it on leetcode.com!', 'info');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-sm cursor-grab"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Sync LeetCode → LeetTrack
              </a>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleCopyBookmarklet}
                  leftIcon={<Copy className="w-3 h-3" />}
                >
                  Copy Bookmarklet URL
                </Button>
                <a
                  href="https://leetcode.com/problemset/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-500 hover:underline"
                >
                  Open LeetCode <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <li>Drag the button above to your browser&apos;s bookmarks bar.</li>
              <li>Log in to <strong>leetcode.com</strong> and click the bookmark.</li>
              <li>
                {bmMode === 'gist' && gistConnected
                  ? 'It merges all solved questions directly into your GitHub Gist.'
                  : 'It downloads leettrack-leetcode-sync.json — import it via Data → Import JSON.'}
              </li>
            </ol>
          </div>
        )}

        {tab === 'json' && (
          <div className="space-y-3">
            <TextArea
              label="Paste LeetCode JSON Export"
              rows={8}
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              placeholder='[{"number": 1, "title": "Two Sum", "difficulty": "Easy", "topics": ["Array", "Hash Table"]}]'
              className="font-mono text-xs"
            />
            <Button variant="primary" className="w-full" onClick={handlePasteImport} leftIcon={<Upload className="w-4 h-4" />}>
              Merge &amp; Auto-Tag Patterns
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
