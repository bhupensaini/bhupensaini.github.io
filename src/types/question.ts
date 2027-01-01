export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionStatus = 'Solved' | 'Attempted' | 'To Revisit';

export type SolveQuality = 'Solo' | 'With Hint' | 'Looked at Solution';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type CodeLanguage =
  | 'Python'
  | 'C++'
  | 'Java'
  | 'JavaScript'
  | 'TypeScript'
  | 'Go'
  | 'Rust'
  | 'SQL'
  | 'Other';

export interface Approach {
  id: string;
  name: string;
  language: CodeLanguage;
  timeComplexity: string;
  spaceComplexity: string;
  notes: string;
  code: string;
}

export interface Question {
  id: string;
  number: number | null;
  title: string;
  url: string;
  difficulty: Difficulty;
  status: QuestionStatus;
  solveQuality: SolveQuality;
  attempts: number;
  timeSpentSec: number;
  /** Topic tags (data structures & CS domains). Synced from LeetCode `topicTags`. */
  topics: string[];
  /** Algorithmic problem-solving pattern tags (e.g., Sliding Window, Two Pointers, Kadane's). */
  patterns: string[];
  /** Backwards-compatible mirror of `topics` for older LeetTrack JSON / Gist schemas. */
  tags: string[];
  companies: string[];
  sheets: string[];
  notes: string;
  approaches: Approach[];
  // Spaced repetition (SM-2)
  nextReviewAt: string | null;
  intervalDays: number;
  easeFactor: number;
  reviewCount: number;
  lastReviewedAt: string | null;
  reviewHistory: string[];
  createdAt: string;
  updatedAt: string;
}

export type SortOption =
  | 'updated_desc'
  | 'created_desc'
  | 'number_asc'
  | 'difficulty_asc'
  | 'difficulty_desc'
  | 'title_asc'
  | 'review_due';

export interface FilterState {
  search: string;
  difficulty: Difficulty | 'All';
  status: QuestionStatus | 'All';
  topic: string;
  pattern: string;
  company: string;
  sheet: string;
  dueOnly: boolean;
  sortBy: SortOption;
}

export interface GistConfig {
  token: string;
  gistId: string;
  lastSynced: string;
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

export interface LeetCodeProfileStats {
  username: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking?: number;
  streak?: number;
}

export interface LeetCodeSubmissionItem {
  title: string;
  titleSlug: string;
  timestamp: number;
  lang?: string;
  number?: number | null;
  difficulty?: Difficulty;
  topics?: string[];
  patterns?: string[];
}

export interface LeetCodeSyncResult {
  added: number;
  updated: number;
  skipped: number;
  addedTitles: string[];
  profile?: LeetCodeProfileStats | null;
}

export type ActiveView = 'questions' | 'analytics' | 'review' | 'form';
