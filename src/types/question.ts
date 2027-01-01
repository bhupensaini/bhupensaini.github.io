export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionStatus = 'Solved' | 'Needs Revision' | 'Attempted';

export type QuestionSource = 'manual' | 'leetcode' | 'sample' | 'import';

export interface Question {
  id: string;
  frontendId?: number;
  title: string;
  slug: string;
  url: string;
  difficulty: Difficulty;
  status: QuestionStatus;
  topics: string[];
  patterns: string[];
  timeComplexity?: string;
  spaceComplexity?: string;
  language?: string;
  notes?: string;
  code?: string;
  confidence: 1 | 2 | 3 | 4 | 5;
  solvedAt: string;
  lastSyncedAt?: string;
  source: QuestionSource;
  acceptanceRate?: number;
  starred?: boolean;
}

export interface QuestionFormData {
  frontendId?: number;
  title: string;
  slug: string;
  url: string;
  difficulty: Difficulty;
  status: QuestionStatus;
  topics: string[];
  patterns: string[];
  timeComplexity: string;
  spaceComplexity: string;
  language: string;
  notes: string;
  code: string;
  confidence: 1 | 2 | 3 | 4 | 5;
  solvedAt: string;
  starred: boolean;
}

export interface LeetCodeUserProfile {
  username: string;
  realName?: string;
  avatar?: string;
  ranking?: number;
  reputation?: number;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalEasy?: number;
  totalMedium?: number;
  totalHard?: number;
  lastSyncedAt: string;
  provider: 'vite-proxy' | 'alfa-api';
}

export interface FilterState {
  search: string;
  difficulties: Difficulty[];
  statuses: QuestionStatus[];
  topics: string[];
  patterns: string[];
  starredOnly: boolean;
  sortBy: 'recent' | 'frontendId' | 'difficulty' | 'title' | 'confidence';
  sortDir: 'asc' | 'desc';
}

export type AppView = 'questions' | 'taxonomy' | 'flashcards' | 'sync';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}
