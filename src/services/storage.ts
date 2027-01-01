import { LANGUAGES, STORAGE_KEYS } from '../constants/presets';
import type { Approach, CodeLanguage, Difficulty, GistConfig, LeetCodeProfileStats, Question, QuestionStatus, SolveQuality } from '../types/question';
import { generateId, uniqueStrings } from '../utils/format';
import { splitLegacyTags } from '../utils/patternDetector';

function normalizeStatus(status?: string): QuestionStatus {
  if (status === 'Attempted' || status === 'To Revisit' || status === 'Solved') return status;
  if (status === 'Revisit' || status === 'Needs Review') return 'To Revisit';
  return 'Solved';
}

function normalizeQuality(quality?: string): SolveQuality {
  if (quality === 'Solo' || quality === 'With Hint' || quality === 'Looked at Solution') return quality;
  if (quality === 'Hint') return 'With Hint';
  if (quality === 'Solution') return 'Looked at Solution';
  return 'Solo';
}

function normalizeDifficulty(difficulty?: string): Difficulty {
  if (difficulty === 'Easy' || difficulty === 'Medium' || difficulty === 'Hard') return difficulty;
  const lower = String(difficulty || '').toLowerCase();
  if (lower === 'easy') return 'Easy';
  if (lower === 'hard') return 'Hard';
  return 'Medium';
}

export function normalizeQuestion(item: Record<string, unknown>): Question {
  const now = new Date().toISOString();
  const title = String(item.title || 'Untitled').trim();

  let approaches: Approach[] = [];
  if (Array.isArray(item.approaches) && item.approaches.length > 0) {
    approaches = item.approaches.map((raw, idx) => {
      const a = (raw || {}) as Record<string, unknown>;
      const lang = String(a.language || 'Python') as CodeLanguage;
      return {
        id: String(a.id || generateId('app')),
        name: String(a.name || `Approach ${idx + 1}`).trim(),
        language: LANGUAGES.includes(lang) ? lang : 'Python',
        timeComplexity: String(a.timeComplexity || '').trim(),
        spaceComplexity: String(a.spaceComplexity || '').trim(),
        notes: String(a.notes || ''),
        code: String(a.code || ''),
      };
    });
  } else if (item.code || item.timeComplexity || item.spaceComplexity) {
    const lang = String(item.language || 'Python') as CodeLanguage;
    approaches = [
      {
        id: generateId('app'),
        name: 'Solution',
        language: LANGUAGES.includes(lang) ? lang : 'Python',
        timeComplexity: String(item.timeComplexity || '').trim(),
        spaceComplexity: String(item.spaceComplexity || '').trim(),
        notes: '',
        code: String(item.code || ''),
      },
    ];
  }

  const rawTags = Array.isArray(item.tags) ? item.tags.map((t) => String(t).trim()).filter(Boolean) : [];
  const rawTopics = Array.isArray(item.topics) ? item.topics.map((t) => String(t).trim()).filter(Boolean) : undefined;
  const rawPatterns = Array.isArray(item.patterns) ? item.patterns.map((p) => String(p).trim()).filter(Boolean) : undefined;

  const { topics, patterns } = splitLegacyTags(title, rawTags, rawTopics, rawPatterns);

  const rawNum = item.number;
  const parsedNum =
    rawNum !== undefined && rawNum !== null && rawNum !== '' && Number.isFinite(Number(rawNum))
      ? Number(rawNum)
      : null;

  return {
    id: String(item.id || generateId('q')),
    number: parsedNum,
    title,
    url: String(item.url || '').trim(),
    difficulty: normalizeDifficulty(item.difficulty as string | undefined),
    status: normalizeStatus(item.status as string | undefined),
    solveQuality: normalizeQuality((item.solveQuality || item.quality) as string | undefined),
    attempts: Number.isFinite(Number(item.attempts)) && Number(item.attempts) >= 0 ? Number(item.attempts) : 1,
    timeSpentSec:
      Number.isFinite(Number(item.timeSpentSec)) && Number(item.timeSpentSec) >= 0 ? Number(item.timeSpentSec) : 0,
    topics,
    patterns,
    // Keep `tags` synced with `topics` for seamless compatibility with the legacy Gist/HTML schema
    tags: uniqueStrings([...topics]),
    companies: Array.isArray(item.companies) ? uniqueStrings(item.companies.map(String)) : [],
    sheets: Array.isArray(item.sheets) ? uniqueStrings(item.sheets.map(String)) : [],
    notes: String(item.notes || ''),
    approaches,
    nextReviewAt: typeof item.nextReviewAt === 'string' && item.nextReviewAt ? item.nextReviewAt : null,
    intervalDays: Number.isFinite(Number(item.intervalDays)) ? Number(item.intervalDays) : 0,
    easeFactor: Number.isFinite(Number(item.easeFactor)) ? Number(item.easeFactor) : 2.5,
    reviewCount: Number.isFinite(Number(item.reviewCount)) ? Number(item.reviewCount) : 0,
    lastReviewedAt: typeof item.lastReviewedAt === 'string' && item.lastReviewedAt ? item.lastReviewedAt : null,
    reviewHistory: Array.isArray(item.reviewHistory) ? item.reviewHistory.map(String).filter(Boolean) : [],
    createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : now,
  };
}

export function loadLocalQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.questions);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeQuestion((item || {}) as Record<string, unknown>));
  } catch {
    return [];
  }
}

export function saveLocalQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadGistConfig(): GistConfig {
  return {
    token: localStorage.getItem(STORAGE_KEYS.gistToken) || '',
    gistId: localStorage.getItem(STORAGE_KEYS.gistId) || '',
    lastSynced: localStorage.getItem(STORAGE_KEYS.gistLastSync) || '',
  };
}

export function saveGistConfig(cfg: GistConfig): void {
  if (cfg.token) localStorage.setItem(STORAGE_KEYS.gistToken, cfg.token);
  else localStorage.removeItem(STORAGE_KEYS.gistToken);
  if (cfg.gistId) localStorage.setItem(STORAGE_KEYS.gistId, cfg.gistId);
  else localStorage.removeItem(STORAGE_KEYS.gistId);
  if (cfg.lastSynced) localStorage.setItem(STORAGE_KEYS.gistLastSync, cfg.lastSynced);
  else localStorage.removeItem(STORAGE_KEYS.gistLastSync);
}

export function loadCachedProfile(): LeetCodeProfileStats | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lcProfile);
    if (!raw) return null;
    return JSON.parse(raw) as LeetCodeProfileStats;
  } catch {
    return null;
  }
}

export function saveCachedProfile(profile: LeetCodeProfileStats | null): void {
  try {
    if (profile) localStorage.setItem(STORAGE_KEYS.lcProfile, JSON.stringify(profile));
    else localStorage.removeItem(STORAGE_KEYS.lcProfile);
  } catch {
    // Ignore storage errors
  }
}

export function questionsToCsv(questions: Question[]): string {
  const headers = [
    'Number',
    'Title',
    'URL',
    'Difficulty',
    'Status',
    'Quality',
    'Topics',
    'Patterns',
    'Companies',
    'Sheets',
    'Attempts',
    'TimeSpentSec',
    'Notes',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = questions.map((q) =>
    [
      q.number ?? '',
      q.title,
      q.url,
      q.difficulty,
      q.status,
      q.solveQuality,
      q.topics.join('; '),
      q.patterns.join('; '),
      q.companies.join('; '),
      q.sheets.join('; '),
      q.attempts,
      q.timeSpentSec,
      q.notes,
    ]
      .map(esc)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function parseCsvQuestions(csvText: string): Question[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstCols = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = firstCols.some((h) => h.includes('title') || h.includes('difficulty') || h.includes('url'));
  const startIdx = hasHeader ? 1 : 0;

  const colIdx = (names: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const i = firstCols.findIndex((h) => names.some((n) => h.includes(n)));
    return i >= 0 ? i : -1;
  };

  const iNum = colIdx(['number', '#'], 0);
  const iTitle = colIdx(['title', 'name'], 1);
  const iUrl = colIdx(['url', 'link'], 2);
  const iDiff = colIdx(['difficulty', 'diff'], 3);
  const iStatus = colIdx(['status'], 4);
  const iTopics = colIdx(['topic', 'tag'], 6);
  const iPatterns = colIdx(['pattern'], 7);
  const iCompanies = colIdx(['compan'], 8);
  const iSheets = colIdx(['sheet', 'list'], 9);
  const iNotes = colIdx(['note'], 12);

  const splitList = (val?: string) =>
    val
      ? val
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const result: Question[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const title = iTitle >= 0 ? cols[iTitle] : cols[0];
    if (!title) continue;
    result.push(
      normalizeQuestion({
        number: iNum >= 0 ? cols[iNum] : null,
        title,
        url: iUrl >= 0 ? cols[iUrl] : '',
        difficulty: iDiff >= 0 ? cols[iDiff] : 'Medium',
        status: iStatus >= 0 ? cols[iStatus] : 'Solved',
        topics: iTopics >= 0 ? splitList(cols[iTopics]) : [],
        patterns: iPatterns >= 0 ? splitList(cols[iPatterns]) : [],
        companies: iCompanies >= 0 ? splitList(cols[iCompanies]) : [],
        sheets: iSheets >= 0 ? splitList(cols[iSheets]) : [],
        notes: iNotes >= 0 ? cols[iNotes] : '',
      }),
    );
  }
  return result;
}
