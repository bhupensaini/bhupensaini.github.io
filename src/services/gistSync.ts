import type { LeetCodeUserProfile, Question } from '@/types/question';

const GIST_TOKEN_KEY = 'leettrack.gist_token.v1';
const GIST_ID_KEY = 'leettrack.gist_id.v1';
const GIST_FILENAME = 'leettrack-data.json';

export interface GistConfig {
  token: string;
  gistId: string;
}

export interface GistBackupPayload {
  app: 'LeetTrack';
  version: 1;
  updatedAt: string;
  profile: LeetCodeUserProfile | null;
  questions: Question[];
}

export function loadGistConfig(): GistConfig {
  try {
    return {
      token: localStorage.getItem(GIST_TOKEN_KEY) ?? '',
      gistId: localStorage.getItem(GIST_ID_KEY) ?? '',
    };
  } catch {
    return { token: '', gistId: '' };
  }
}

export function saveGistConfig(config: GistConfig): void {
  try {
    const token = config.token.trim();
    const gistId = config.gistId.trim();
    if (token) localStorage.setItem(GIST_TOKEN_KEY, token);
    else localStorage.removeItem(GIST_TOKEN_KEY);

    if (gistId) localStorage.setItem(GIST_ID_KEY, gistId);
    else localStorage.removeItem(GIST_ID_KEY);
  } catch {
    // ignore
  }
}

export function clearGistConfig(): void {
  try {
    localStorage.removeItem(GIST_TOKEN_KEY);
    localStorage.removeItem(GIST_ID_KEY);
  } catch {
    // ignore
  }
}

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };
}

export async function pushToGist(
  token: string,
  gistId: string,
  questions: Question[],
  profile: LeetCodeUserProfile | null
): Promise<{ gistId: string; htmlUrl: string; updatedAt: string }> {
  const cleanToken = token.trim();
  const cleanId = gistId.trim();
  if (!cleanToken) {
    throw new Error('Enter a GitHub Personal Access Token with the "gist" scope.');
  }

  const updatedAt = new Date().toISOString();
  const payload: GistBackupPayload = {
    app: 'LeetTrack',
    version: 1,
    updatedAt,
    profile,
    questions,
  };

  const body = {
    description: 'LeetTrack — Personal LeetCode Progress Sync',
    public: false,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(payload, null, 2),
      },
    },
  };

  const url = cleanId
    ? `https://api.github.com/gists/${encodeURIComponent(cleanId)}`
    : 'https://api.github.com/gists';

  const res = await fetch(url, {
    method: cleanId ? 'PATCH' : 'POST',
    headers: authHeaders(cleanToken),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid GitHub token. Ensure it has the "gist" scope.');
    if (res.status === 404) throw new Error('Gist ID not found. Leave Gist ID blank to create a new private gist.');
    throw new Error(`GitHub Gist API returned HTTP ${res.status}.`);
  }

  const data = (await res.json()) as { id: string; html_url: string };
  saveGistConfig({ token: cleanToken, gistId: data.id });
  return { gistId: data.id, htmlUrl: data.html_url, updatedAt };
}

export async function pullFromGist(
  token: string,
  gistId: string
): Promise<GistBackupPayload> {
  const cleanToken = token.trim();
  const cleanId = gistId.trim();
  if (!cleanToken || !cleanId) {
    throw new Error('Both GitHub token and Gist ID are required to pull.');
  }

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(cleanId)}`, {
    method: 'GET',
    headers: authHeaders(cleanToken),
  });

  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid GitHub token. Ensure it has the "gist" scope.');
    if (res.status === 404) throw new Error('Gist ID not found.');
    throw new Error(`GitHub Gist API returned HTTP ${res.status}.`);
  }

  const data = (await res.json()) as {
    files?: Record<string, { content?: string }>;
  };

  const file = data.files?.[GIST_FILENAME];
  if (!file?.content) {
    throw new Error(`Gist does not contain "${GIST_FILENAME}".`);
  }

  const parsed = JSON.parse(file.content) as Partial<GistBackupPayload>;
  if (!Array.isArray(parsed.questions)) {
    throw new Error('Gist data is invalid (missing questions array).');
  }

  saveGistConfig({ token: cleanToken, gistId: cleanId });
  return {
    app: 'LeetTrack',
    version: 1,
    updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    profile: parsed.profile ?? null,
    questions: parsed.questions,
  };
}
