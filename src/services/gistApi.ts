import { GIST_FILENAME, GITHUB_API_BASE } from '../constants/presets';
import type { GistConfig, Question } from '../types/question';
import { extractSlugFromUrl, normalizeTitleKey, uniqueStrings } from '../utils/format';
import { normalizeQuestion } from './storage';

function githubHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export function isGistConnected(cfg: GistConfig): boolean {
  return Boolean(cfg.token && cfg.gistId);
}

export function mergeQuestions(localList: Question[], remoteList: Question[]): Question[] {
  const byKey = new Map<string, Question>();

  const getKey = (q: Question) => {
    const slug = extractSlugFromUrl(q.url);
    if (slug) return `slug:${slug}`;
    return `id:${q.id}`;
  };

  const titleIndex = new Map<string, string>();

  const insert = (item: Question) => {
    const primaryKey = getKey(item);
    const titleKey = normalizeTitleKey(item.title);
    const existingKey = byKey.has(primaryKey) ? primaryKey : titleKey ? titleIndex.get(titleKey) : undefined;

    if (!existingKey) {
      byKey.set(primaryKey, item);
      if (titleKey) titleIndex.set(titleKey, primaryKey);
      return;
    }

    const existing = byKey.get(existingKey)!;
    const tExisting = new Date(existing.updatedAt || existing.createdAt).getTime();
    const tIncoming = new Date(item.updatedAt || item.createdAt).getTime();
    const winner = tIncoming >= tExisting ? item : existing;
    const loser = winner === item ? existing : item;

    const mergedTopics = uniqueStrings([...winner.topics, ...loser.topics]);
    const mergedPatterns = uniqueStrings([...winner.patterns, ...loser.patterns]);

    byKey.set(existingKey, {
      ...winner,
      number: winner.number ?? loser.number,
      url: winner.url || loser.url,
      topics: mergedTopics,
      patterns: mergedPatterns,
      tags: mergedTopics,
      companies: uniqueStrings([...winner.companies, ...loser.companies]),
      sheets: uniqueStrings([...winner.sheets, ...loser.sheets]),
      notes: winner.notes || loser.notes,
      approaches: winner.approaches.length >= loser.approaches.length ? winner.approaches : loser.approaches,
      reviewHistory: uniqueStrings([...winner.reviewHistory, ...loser.reviewHistory]),
    });
  };

  localList.forEach(insert);
  remoteList.forEach(insert);

  return Array.from(byKey.values()).sort(
    (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime(),
  );
}

export async function fetchGistQuestions(cfg: GistConfig): Promise<Question[]> {
  const res = await fetch(`${GITHUB_API_BASE}/${encodeURIComponent(cfg.gistId)}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
    },
  });
  if (!res.ok) {
    throw new Error(`GitHub Gist fetch failed (HTTP ${res.status})`);
  }
  const data = await res.json();
  const file = data?.files?.[GIST_FILENAME];
  if (!file || !file.content) return [];
  const parsed = JSON.parse(file.content);
  if (!Array.isArray(parsed)) return [];
  return parsed.map((item) => normalizeQuestion((item || {}) as Record<string, unknown>));
}

export async function pushGistQuestions(cfg: GistConfig, questions: Question[]): Promise<void> {
  const res = await fetch(`${GITHUB_API_BASE}/${encodeURIComponent(cfg.gistId)}`, {
    method: 'PATCH',
    headers: githubHeaders(cfg.token),
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(questions, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`GitHub Gist update failed (HTTP ${res.status})`);
  }
}

export async function createGist(token: string, questions: Question[]): Promise<string> {
  const res = await fetch(GITHUB_API_BASE, {
    method: 'POST',
    headers: githubHeaders(token),
    body: JSON.stringify({
      description: 'LeetTrack — Synced LeetCode question tracker data',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(questions, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Could not create GitHub Gist (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data?.id) throw new Error('GitHub API did not return a Gist ID');
  return String(data.id);
}
