import { inferPatterns } from '@/data/taxonomy';
import { parseLeetCodeSlug } from '@/lib/utils';
import type { Difficulty, LeetCodeUserProfile, Question } from '@/types/question';

const QUESTIONS_KEY = 'leettrack.questions.v1';
const PROFILE_KEY = 'leettrack.profile.v1';
const THEME_KEY = 'leettrack.theme.v1';

export type ThemeMode = 'dark' | 'light';

export function loadQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Question[]).filter((q) => q.source !== 'sample');
  } catch {
    return [];
  }
}

export function saveQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // ignore storage quota errors
  }
}

export function loadProfile(): LeetCodeUserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LeetCodeUserProfile;
  } catch {
    return null;
  }
}

export function saveProfile(profile: LeetCodeUserProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(PROFILE_KEY);
    } else {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function serializeQuestionsToJson(questions: Question[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'LeetTrack',
      version: 1,
      questions,
    },
    null,
    2
  );
}

export function serializeQuestionsToCsv(questions: Question[]): string {
  const escape = (val: string | number | undefined) => {
    const str = val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'ID',
    'Title',
    'Slug',
    'Difficulty',
    'Status',
    'Topics',
    'Patterns',
    'Confidence',
    'Time Complexity',
    'Space Complexity',
    'Language',
    'Solved At',
    'URL',
  ];

  const rows = questions.map((q) =>
    [
      q.frontendId ?? '',
      q.title,
      q.slug,
      q.difficulty,
      q.status,
      q.topics.join('; '),
      q.patterns.join('; '),
      q.confidence,
      q.timeComplexity ?? '',
      q.spaceComplexity ?? '',
      q.language ?? '',
      q.solvedAt,
      q.url,
    ]
      .map(escape)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function parseImportedQuestionsJson(rawText: string): Question[] {
  const parsed = JSON.parse(rawText);
  const items: unknown[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { questions?: unknown[] }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : [];

  const validDifficulties = new Set<Difficulty>(['Easy', 'Medium', 'Hard']);

  return items
    .map((item, idx): Question | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const rawSlug =
        typeof obj.slug === 'string'
          ? obj.slug
          : typeof obj.titleSlug === 'string'
            ? obj.titleSlug
            : typeof obj.url === 'string'
              ? obj.url
              : title;
      const slug = parseLeetCodeSlug(rawSlug) || '';
      if (!title && !slug) return null;

      const finalTitle =
        title ||
        slug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      const diffStr = typeof obj.difficulty === 'string' ? obj.difficulty : 'Medium';
      const difficulty: Difficulty = validDifficulties.has(diffStr as Difficulty)
        ? (diffStr as Difficulty)
        : 'Medium';
      const topics = Array.isArray(obj.topics)
        ? obj.topics.filter((t): t is string => typeof t === 'string')
        : Array.isArray(obj.topicTags)
          ? obj.topicTags
              .map((t) =>
                typeof t === 'string'
                  ? t
                  : typeof t === 'object' && t && 'name' in t
                    ? String((t as { name: unknown }).name)
                    : ''
              )
              .filter(Boolean)
          : [];
      const patterns =
        Array.isArray(obj.patterns) && obj.patterns.length > 0
          ? obj.patterns.filter((p): p is string => typeof p === 'string')
          : inferPatterns(finalTitle, topics);
      const status =
        obj.status === 'Solved' || obj.status === 'Needs Revision' || obj.status === 'Attempted'
          ? obj.status
          : 'Solved';
      const confNum = Number(obj.confidence);
      const confidence = (
        confNum >= 1 && confNum <= 5 ? Math.round(confNum) : 3
      ) as 1 | 2 | 3 | 4 | 5;

      return {
        id: typeof obj.id === 'string' && obj.id ? obj.id : `import-${slug}-${Date.now()}-${idx}`,
        frontendId:
          typeof obj.frontendId === 'number'
            ? obj.frontendId
            : Number.isFinite(Number(obj.questionFrontendId))
              ? Number(obj.questionFrontendId)
              : undefined,
        title: finalTitle,
        slug,
        url:
          typeof obj.url === 'string' && obj.url
            ? obj.url
            : `https://leetcode.com/problems/${slug}/`,
        difficulty,
        status,
        topics,
        patterns,
        timeComplexity: typeof obj.timeComplexity === 'string' ? obj.timeComplexity : undefined,
        spaceComplexity: typeof obj.spaceComplexity === 'string' ? obj.spaceComplexity : undefined,
        language: typeof obj.language === 'string' ? obj.language : undefined,
        notes: typeof obj.notes === 'string' ? obj.notes : undefined,
        code: typeof obj.code === 'string' ? obj.code : undefined,
        confidence,
        solvedAt:
          typeof obj.solvedAt === 'string' && !Number.isNaN(new Date(obj.solvedAt).getTime())
            ? obj.solvedAt
            : new Date().toISOString(),
        source: 'import',
        acceptanceRate:
          typeof obj.acceptanceRate === 'number' ? obj.acceptanceRate : undefined,
        starred: Boolean(obj.starred),
      };
    })
    .filter((q): q is Question => q !== null);
}
