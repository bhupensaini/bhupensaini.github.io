import { inferPatterns } from '@/data/taxonomy';
import type { Difficulty, LeetCodeUserProfile, Question } from '@/types/question';

export const DEFAULT_USERNAME = 'bhupensaini';

const PROXY_ENDPOINT = '/api/leetcode';
const CUSTOM_PROXY_KEY = 'leettrack.proxy_url.v1';
const ALFA_API_BASE = 'https://alfa-leetcode-api.onrender.com';

export function getLeetCodeProxyUrl(): string {
  const envUrl = (import.meta.env.VITE_LEETCODE_PROXY_URL as string | undefined)?.trim();
  if (envUrl) return envUrl;
  try {
    const saved = localStorage.getItem(CUSTOM_PROXY_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // ignore
  }
  return PROXY_ENDPOINT;
}

export function setCustomProxyUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (!trimmed) {
      localStorage.removeItem(CUSTOM_PROXY_KEY);
    } else {
      localStorage.setItem(CUSTOM_PROXY_KEY, trimmed);
    }
  } catch {
    // ignore
  }
}

const SOLVED_PROBLEMSET_QUERY = `
  query problemsetSolved($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(
      categorySlug: $categorySlug
      limit: $limit
      skip: $skip
      filters: $filters
    ) {
      total: totalNum
      questions: data {
        acRate
        difficulty
        frontendQuestionId: questionFrontendId
        paidOnly: isPaidOnly
        status
        title
        titleSlug
        topicTags {
          name
          slug
        }
      }
    }
  }
`;

const PROFILE_QUERY = `
  query userSyncProfile($username: String!) {
    allQuestionsCount {
      difficulty
      count
    }
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
        reputation
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
    recentAcSubmissionList(username: $username, limit: 20) {
      id
      title
      titleSlug
      timestamp
      lang
    }
  }
`;

const QUESTION_DETAIL_QUERY = `
  query questionMetadata($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      questionFrontendId
      title
      titleSlug
      difficulty
      acRate
      isPaidOnly
      topicTags {
        name
        slug
      }
    }
  }
`;

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

interface RawProfilePayload {
  allQuestionsCount?: Array<{ difficulty: string; count: number }>;
  matchedUser?: {
    username: string;
    profile?: {
      realName?: string;
      userAvatar?: string;
      ranking?: number;
      reputation?: number;
    };
    submitStatsGlobal?: {
      acSubmissionNum?: Array<{ difficulty: string; count: number }>;
    };
  } | null;
  recentAcSubmissionList?: Array<{
    id: string;
    title: string;
    titleSlug: string;
    timestamp: string;
    lang?: string;
  }>;
}

interface RawQuestionPayload {
  question?: {
    questionFrontendId?: string;
    title?: string;
    titleSlug?: string;
    difficulty?: string;
    acRate?: number;
    topicTags?: Array<{ name: string; slug: string }>;
  } | null;
}

export interface SyncProgress {
  stage: 'profile' | 'submissions' | 'details' | 'done';
  message: string;
  completed?: number;
  total?: number;
}

export interface SyncResult {
  profile: LeetCodeUserProfile;
  questions: Question[];
  provider: 'vite-proxy' | 'alfa-api';
  warning?: string;
}

export interface FetchedQuestionMeta {
  frontendId?: number;
  title: string;
  slug: string;
  url: string;
  difficulty: Difficulty;
  topics: string[];
  patterns: string[];
  acceptanceRate?: number;
}

function normalizeDifficulty(raw?: string): Difficulty {
  if (raw === 'Easy' || raw === 'Medium' || raw === 'Hard') return raw;
  return 'Medium';
}

function normalizeLang(lang?: string): string | undefined {
  if (!lang) return undefined;
  const map: Record<string, string> = {
    typescript: 'TypeScript',
    javascript: 'JavaScript',
    python3: 'Python',
    python: 'Python',
    cpp: 'C++',
    java: 'Java',
    golang: 'Go',
    rust: 'Rust',
    csharp: 'C#',
    c: 'C',
  };
  return map[lang.toLowerCase()] || lang;
}

async function queryLeetCodeGraphQL<T>(
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal,
  sessionCookie?: string
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionCookie && sessionCookie.trim()) {
    headers['X-LeetCode-Session'] = sessionCookie.trim();
  }

  const endpoint = getLeetCodeProxyUrl();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    signal,
  });

  if (res.status === 404 || res.status === 405) {
    throw new Error(
      'LeetCode proxy is not configured for this site yet. Deploy cloudflare-worker/worker.js (free) and paste your Worker URL in Proxy URL below, or run `npm run dev` locally.'
    );
  }

  if (!res.ok) {
    throw new Error(`Proxy responded with HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Local LeetCode proxy is unavailable in this environment');
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors && json.errors.length > 0 && !json.data) {
    throw new Error(json.errors[0].message);
  }
  if (!json.data) {
    throw new Error('Empty response from LeetCode API');
  }
  return json.data;
}

export async function fetchQuestionBySlug(
  slug: string,
  signal?: AbortSignal
): Promise<FetchedQuestionMeta> {
  // Primary: local Vite GraphQL proxy
  try {
    const data = await queryLeetCodeGraphQL<RawQuestionPayload>(
      QUESTION_DETAIL_QUERY,
      { titleSlug: slug },
      signal
    );
    const q = data.question;
    if (!q || !q.title) {
      throw new Error(`Question "${slug}" not found on LeetCode`);
    }
    const topics = (q.topicTags || []).map((t) => t.name);
    const difficulty = normalizeDifficulty(q.difficulty);
    return {
      frontendId: q.questionFrontendId ? Number(q.questionFrontendId) : undefined,
      title: q.title,
      slug: q.titleSlug || slug,
      url: `https://leetcode.com/problems/${q.titleSlug || slug}/`,
      difficulty,
      topics,
      patterns: inferPatterns(q.title, topics),
      acceptanceRate: typeof q.acRate === 'number' ? Number(q.acRate.toFixed(1)) : undefined,
    };
  } catch (proxyErr) {
    if (proxyErr instanceof Error && proxyErr.message.includes('not found on LeetCode')) {
      throw proxyErr;
    }
    // Fallback: alfa-leetcode-api (public CORS-enabled API)
    const res = await fetch(`${ALFA_API_BASE}/select?titleSlug=${encodeURIComponent(slug)}`, {
      signal,
    });
    if (!res.ok) {
      throw new Error(`Could not fetch metadata for "${slug}" (HTTP ${res.status})`);
    }
    const q = (await res.json()) as {
      questionFrontendId?: string;
      questionTitle?: string;
      title?: string;
      titleSlug?: string;
      difficulty?: string;
      topicTags?: Array<{ name: string }>;
    };
    const title = q.questionTitle || q.title;
    if (!title) {
      throw new Error(`Question "${slug}" not found`);
    }
    const topics = (q.topicTags || []).map((t) => t.name);
    return {
      frontendId: q.questionFrontendId ? Number(q.questionFrontendId) : undefined,
      title,
      slug: q.titleSlug || slug,
      url: `https://leetcode.com/problems/${q.titleSlug || slug}/`,
      difficulty: normalizeDifficulty(q.difficulty),
      topics,
      patterns: inferPatterns(title, topics),
    };
  }
}

async function syncViaProxy(
  username: string,
  onProgress?: (p: SyncProgress) => void,
  signal?: AbortSignal
): Promise<SyncResult> {
  onProgress?.({ stage: 'profile', message: `Connecting to LeetCode for @${username}...` });

  const data = await queryLeetCodeGraphQL<RawProfilePayload>(
    PROFILE_QUERY,
    { username },
    signal
  );

  if (!data.matchedUser) {
    throw new Error(`USER_NOT_FOUND:${username}`);
  }

  const user = data.matchedUser;
  const stats = user.submitStatsGlobal?.acSubmissionNum || [];
  const totals = data.allQuestionsCount || [];
  const findCount = (arr: Array<{ difficulty: string; count: number }>, key: string) =>
    arr.find((x) => x.difficulty === key)?.count ?? 0;

  const now = new Date().toISOString();
  const profile: LeetCodeUserProfile = {
    username: user.username,
    realName: user.profile?.realName || undefined,
    avatar: user.profile?.userAvatar || undefined,
    ranking: user.profile?.ranking || undefined,
    reputation: user.profile?.reputation || undefined,
    totalSolved: findCount(stats, 'All'),
    easySolved: findCount(stats, 'Easy'),
    mediumSolved: findCount(stats, 'Medium'),
    hardSolved: findCount(stats, 'Hard'),
    totalEasy: findCount(totals, 'Easy') || undefined,
    totalMedium: findCount(totals, 'Medium') || undefined,
    totalHard: findCount(totals, 'Hard') || undefined,
    lastSyncedAt: now,
    provider: 'vite-proxy',
  };

  const rawSubs = data.recentAcSubmissionList || [];
  // Deduplicate by titleSlug, keeping most recent submission
  const uniqueMap = new Map<string, (typeof rawSubs)[number]>();
  for (const sub of rawSubs) {
    if (!uniqueMap.has(sub.titleSlug)) {
      uniqueMap.set(sub.titleSlug, sub);
    }
  }
  const uniqueSubs = Array.from(uniqueMap.values());

  onProgress?.({
    stage: 'details',
    message: `Enriching ${uniqueSubs.length} recent accepted problems with difficulty, topics & patterns...`,
    completed: 0,
    total: uniqueSubs.length,
  });

  const questions: Question[] = [];
  const concurrency = 4;
  for (let i = 0; i < uniqueSubs.length; i += concurrency) {
    const batch = uniqueSubs.slice(i, i + concurrency);
    const results = await Promise.all(
      batch.map(async (sub) => {
        const solvedAt = new Date(Number(sub.timestamp) * 1000).toISOString();
        try {
          const meta = await queryLeetCodeGraphQL<RawQuestionPayload>(
            QUESTION_DETAIL_QUERY,
            { titleSlug: sub.titleSlug },
            signal
          );
          const q = meta.question;
          const topics = (q?.topicTags || []).map((t) => t.name);
          const title = q?.title || sub.title;
          const qItem: Question = {
            id: `lc-${sub.titleSlug}`,
            frontendId: q?.questionFrontendId ? Number(q.questionFrontendId) : undefined,
            title,
            slug: sub.titleSlug,
            url: `https://leetcode.com/problems/${sub.titleSlug}/`,
            difficulty: normalizeDifficulty(q?.difficulty),
            status: 'Solved',
            topics,
            patterns: inferPatterns(title, topics),
            language: normalizeLang(sub.lang),
            confidence: 3,
            solvedAt,
            lastSyncedAt: now,
            source: 'leetcode',
            acceptanceRate:
              typeof q?.acRate === 'number' ? Number(q.acRate.toFixed(1)) : undefined,
          };
          return qItem;
        } catch {
          return {
            id: `lc-${sub.titleSlug}`,
            title: sub.title,
            slug: sub.titleSlug,
            url: `https://leetcode.com/problems/${sub.titleSlug}/`,
            difficulty: 'Medium' as Difficulty,
            status: 'Solved' as const,
            topics: [],
            patterns: inferPatterns(sub.title, []),
            language: normalizeLang(sub.lang),
            confidence: 3 as const,
            solvedAt,
            lastSyncedAt: now,
            source: 'leetcode' as const,
          };
        }
      })
    );
    questions.push(...results);
    onProgress?.({
      stage: 'details',
      message: `Enriched ${questions.length} / ${uniqueSubs.length} problems...`,
      completed: questions.length,
      total: uniqueSubs.length,
    });
  }

  onProgress?.({
    stage: 'done',
    message: `Synced ${questions.length} recent accepted problems from @${profile.username}.`,
    completed: questions.length,
    total: uniqueSubs.length,
  });

  return {
    profile,
    questions,
    provider: 'vite-proxy',
    warning:
      profile.totalSolved > questions.length
        ? `LeetCode's public endpoint returns your 20 most recent accepted submissions (${questions.length} unique imported). Use Bulk Import or JSON/CSV Import below to bring in the rest of your ${profile.totalSolved} solved problems.`
        : undefined,
  };
}

async function syncViaAlfaApi(
  username: string,
  onProgress?: (p: SyncProgress) => void,
  signal?: AbortSignal
): Promise<SyncResult> {
  onProgress?.({
    stage: 'profile',
    message: `Local proxy unavailable — falling back to public LeetCode API for @${username}...`,
  });

  const [profileRes, solvedRes, acRes] = await Promise.all([
    fetch(`${ALFA_API_BASE}/${encodeURIComponent(username)}`, { signal }),
    fetch(`${ALFA_API_BASE}/${encodeURIComponent(username)}/solved`, { signal }),
    fetch(`${ALFA_API_BASE}/${encodeURIComponent(username)}/acSubmission?limit=20`, { signal }),
  ]);

  if (profileRes.status === 404) {
    throw new Error(`USER_NOT_FOUND:${username}`);
  }
  if (!profileRes.ok || !solvedRes.ok) {
    throw new Error(`Public LeetCode API returned HTTP ${profileRes.status}`);
  }

  const profileData = (await profileRes.json()) as {
    username?: string;
    name?: string;
    avatar?: string;
    ranking?: number;
    reputation?: number;
    errors?: Array<{ message: string }>;
  };

  if (profileData.errors?.length) {
    throw new Error(`USER_NOT_FOUND:${username}`);
  }

  const solvedData = (await solvedRes.json()) as {
    solvedProblem?: number;
    easySolved?: number;
    mediumSolved?: number;
    hardSolved?: number;
  };

  const now = new Date().toISOString();
  const profile: LeetCodeUserProfile = {
    username: profileData.username || username,
    realName: profileData.name || undefined,
    avatar: profileData.avatar || undefined,
    ranking: profileData.ranking || undefined,
    reputation: profileData.reputation || undefined,
    totalSolved: solvedData.solvedProblem ?? 0,
    easySolved: solvedData.easySolved ?? 0,
    mediumSolved: solvedData.mediumSolved ?? 0,
    hardSolved: solvedData.hardSolved ?? 0,
    lastSyncedAt: now,
    provider: 'alfa-api',
  };

  let rawSubs: Array<{ title: string; titleSlug: string; timestamp: string; lang?: string }> = [];
  if (acRes.ok) {
    const acData = (await acRes.json()) as { submission?: typeof rawSubs };
    rawSubs = acData.submission || [];
  }

  const uniqueMap = new Map<string, (typeof rawSubs)[number]>();
  for (const sub of rawSubs) {
    if (!uniqueMap.has(sub.titleSlug)) {
      uniqueMap.set(sub.titleSlug, sub);
    }
  }
  const uniqueSubs = Array.from(uniqueMap.values());

  onProgress?.({
    stage: 'details',
    message: `Fetched ${uniqueSubs.length} recent accepted problems. Adding metadata...`,
    completed: 0,
    total: uniqueSubs.length,
  });

  const questions: Question[] = [];
  for (let i = 0; i < uniqueSubs.length; i++) {
    const sub = uniqueSubs[i];
    const solvedAt = new Date(Number(sub.timestamp) * 1000).toISOString();
    try {
      const meta = await fetchQuestionBySlug(sub.titleSlug, signal);
      questions.push({
        id: `lc-${sub.titleSlug}`,
        frontendId: meta.frontendId,
        title: meta.title,
        slug: meta.slug,
        url: meta.url,
        difficulty: meta.difficulty,
        status: 'Solved',
        topics: meta.topics,
        patterns: meta.patterns,
        language: normalizeLang(sub.lang),
        confidence: 3,
        solvedAt,
        lastSyncedAt: now,
        source: 'leetcode',
        acceptanceRate: meta.acceptanceRate,
      });
    } catch {
      questions.push({
        id: `lc-${sub.titleSlug}`,
        title: sub.title,
        slug: sub.titleSlug,
        url: `https://leetcode.com/problems/${sub.titleSlug}/`,
        difficulty: 'Medium',
        status: 'Solved',
        topics: [],
        patterns: inferPatterns(sub.title, []),
        language: normalizeLang(sub.lang),
        confidence: 3,
        solvedAt,
        lastSyncedAt: now,
        source: 'leetcode',
      });
    }
    onProgress?.({
      stage: 'details',
      message: `Enriched ${i + 1} / ${uniqueSubs.length} problems...`,
      completed: i + 1,
      total: uniqueSubs.length,
    });
  }

  onProgress?.({
    stage: 'done',
    message: `Synced ${questions.length} recent accepted problems via fallback API.`,
    completed: questions.length,
    total: uniqueSubs.length,
  });

  return {
    profile,
    questions,
    provider: 'alfa-api',
    warning:
      'Synced via the public fallback API. Public endpoints return up to 20 recent accepted submissions.',
  };
}

export async function syncAllSolvedWithSession(
  rawUsername: string,
  sessionCookie: string,
  onProgress?: (p: SyncProgress) => void,
  signal?: AbortSignal
): Promise<SyncResult> {
  const username = (rawUsername.trim() || DEFAULT_USERNAME).replace(/^@/, '');
  const cookie = sessionCookie.trim();
  if (!cookie) {
    throw new Error('Paste your LEETCODE_SESSION cookie to fetch all solved questions.');
  }

  onProgress?.({ stage: 'profile', message: `Verifying profile @${username}...` });

  const profileData = await queryLeetCodeGraphQL<RawProfilePayload>(
    PROFILE_QUERY,
    { username },
    signal,
    cookie
  );

  if (!profileData.matchedUser) {
    throw new Error(`LeetCode user "${username}" was not found.`);
  }

  const user = profileData.matchedUser;
  const stats = user.submitStatsGlobal?.acSubmissionNum || [];
  const totals = profileData.allQuestionsCount || [];
  const findCount = (arr: Array<{ difficulty: string; count: number }>, key: string) =>
    arr.find((x) => x.difficulty === key)?.count ?? 0;

  const now = new Date().toISOString();
  const profile: LeetCodeUserProfile = {
    username: user.username,
    realName: user.profile?.realName || undefined,
    avatar: user.profile?.userAvatar || undefined,
    ranking: user.profile?.ranking || undefined,
    reputation: user.profile?.reputation || undefined,
    totalSolved: findCount(stats, 'All'),
    easySolved: findCount(stats, 'Easy'),
    mediumSolved: findCount(stats, 'Medium'),
    hardSolved: findCount(stats, 'Hard'),
    totalEasy: findCount(totals, 'Easy') || undefined,
    totalMedium: findCount(totals, 'Medium') || undefined,
    totalHard: findCount(totals, 'Hard') || undefined,
    lastSyncedAt: now,
    provider: 'vite-proxy',
  };

  // Map recent submission timestamps so recently solved items keep exact dates
  const recentTimestamps = new Map<string, { solvedAt: string; lang?: string }>();
  for (const sub of profileData.recentAcSubmissionList || []) {
    if (!recentTimestamps.has(sub.titleSlug)) {
      recentTimestamps.set(sub.titleSlug, {
        solvedAt: new Date(Number(sub.timestamp) * 1000).toISOString(),
        lang: normalizeLang(sub.lang),
      });
    }
  }

  const pageSize = 100;
  let skip = 0;
  let totalExpected = profile.totalSolved;
  const allQuestions: Question[] = [];

  interface SolvedListPayload {
    problemsetQuestionList?: {
      total?: number;
      questions?: Array<{
        acRate?: number;
        difficulty?: string;
        frontendQuestionId?: string;
        status?: string | null;
        title?: string;
        titleSlug?: string;
        topicTags?: Array<{ name: string; slug: string }>;
      }>;
    };
  }

  onProgress?.({
    stage: 'details',
    message: `Fetching all solved questions for @${username}...`,
    completed: 0,
    total: Math.max(totalExpected, 1),
  });

  while (true) {
    const page = await queryLeetCodeGraphQL<SolvedListPayload>(
      SOLVED_PROBLEMSET_QUERY,
      {
        categorySlug: '',
        limit: pageSize,
        skip,
        filters: { status: 'AC' },
      },
      signal,
      cookie
    );

    const list = page.problemsetQuestionList;
    const rows = list?.questions || [];
    if (typeof list?.total === 'number' && list.total > 0) {
      totalExpected = list.total;
    }

    if (rows.length === 0) break;

    for (const q of rows) {
      const slug = q.titleSlug || '';
      if (!slug || !q.title) continue;
      // Double-check authenticated status if LeetCode returned unfiltered rows
      if (skip === 0 && rows.length >= 100 && q.status === null && totalExpected > profile.totalSolved + 20) {
        throw new Error(
          'Your LEETCODE_SESSION cookie appears to be expired or invalid. Please copy a fresh cookie from leetcode.com.'
        );
      }
      const topics = (q.topicTags || []).map((t) => t.name);
      const recent = recentTimestamps.get(slug);
      allQuestions.push({
        id: `lc-${slug}`,
        frontendId: q.frontendQuestionId ? Number(q.frontendQuestionId) : undefined,
        title: q.title,
        slug,
        url: `https://leetcode.com/problems/${slug}/`,
        difficulty: normalizeDifficulty(q.difficulty),
        status: 'Solved',
        topics,
        patterns: inferPatterns(q.title, topics),
        language: recent?.lang,
        confidence: 3,
        solvedAt: recent?.solvedAt ?? now,
        lastSyncedAt: now,
        source: 'leetcode',
        acceptanceRate: typeof q.acRate === 'number' ? Number(q.acRate.toFixed(1)) : undefined,
      });
    }

    onProgress?.({
      stage: 'details',
      message: `Fetched ${allQuestions.length} / ${totalExpected} solved questions...`,
      completed: allQuestions.length,
      total: totalExpected,
    });

    skip += rows.length;
    if (skip >= totalExpected || rows.length < pageSize) break;
  }

  if (allQuestions.length === 0) {
    throw new Error(
      'No solved questions returned. Make sure your LEETCODE_SESSION cookie is valid and belongs to bhupensaini.'
    );
  }

  onProgress?.({
    stage: 'done',
    message: `Synced all ${allQuestions.length} solved questions from @${profile.username}!`,
    completed: allQuestions.length,
    total: allQuestions.length,
  });

  return {
    profile,
    questions: allQuestions,
    provider: 'vite-proxy',
  };
}

export async function syncLeetCodeAccount(
  rawUsername: string,
  onProgress?: (p: SyncProgress) => void,
  signal?: AbortSignal
): Promise<SyncResult> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!username) {
    throw new Error('Please enter a LeetCode username.');
  }

  try {
    return await syncViaProxy(username, onProgress, signal);
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('USER_NOT_FOUND:')) {
      throw new Error(`LeetCode user "${username}" was not found. Double-check the username.`);
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Fallback to public API when proxy cannot reach leetcode.com or is absent
    try {
      return await syncViaAlfaApi(username, onProgress, signal);
    } catch (fallbackErr) {
      if (fallbackErr instanceof Error && fallbackErr.message.startsWith('USER_NOT_FOUND:')) {
        throw new Error(`LeetCode user "${username}" was not found.`);
      }
      const proxyMsg = err instanceof Error ? err.message : 'Unknown error';
      const fallbackMsg = fallbackErr instanceof Error ? fallbackErr.message : 'Unknown error';
      throw new Error(
        `Unable to sync "${username}". Primary proxy error: ${proxyMsg}. Fallback API error: ${fallbackMsg}.`
      );
    }
  }
}

export function mergeSyncedQuestions(
  existing: Question[],
  incoming: Question[]
): { merged: Question[]; added: number; updated: number } {
  const bySlug = new Map<string, Question>();
  for (const q of existing) {
    bySlug.set(q.slug.toLowerCase(), q);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const key = inc.slug.toLowerCase();
    const prev = bySlug.get(key);
    if (!prev) {
      bySlug.set(key, inc);
      added++;
    } else {
      // Preserve user's notes, code, custom tags, confidence, and starred state
      const mergedTopics = Array.from(new Set([...prev.topics, ...inc.topics]));
      const mergedPatterns = Array.from(new Set([...prev.patterns, ...inc.patterns]));
      bySlug.set(key, {
        ...prev,
        frontendId: prev.frontendId ?? inc.frontendId,
        difficulty: inc.difficulty || prev.difficulty,
        acceptanceRate: inc.acceptanceRate ?? prev.acceptanceRate,
        topics: mergedTopics,
        patterns: mergedPatterns,
        lastSyncedAt: inc.lastSyncedAt ?? new Date().toISOString(),
        solvedAt:
          new Date(inc.solvedAt).getTime() > new Date(prev.solvedAt).getTime()
            ? inc.solvedAt
            : prev.solvedAt,
        source: prev.source === 'sample' ? 'leetcode' : prev.source,
      });
      updated++;
    }
  }

  return { merged: Array.from(bySlug.values()), added, updated };
}
