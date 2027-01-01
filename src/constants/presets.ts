import type { CodeLanguage, Difficulty, QuestionStatus, SolveQuality } from '../types/question';

export const STORAGE_KEYS = {
  questions: 'leettrack_questions_v1',
  theme: 'leettrack_theme_v1',
  gistToken: 'leettrack_gist_token_v1',
  gistId: 'leettrack_gist_id_v1',
  gistLastSync: 'leettrack_gist_last_sync_v1',
  lcUsername: 'leettrack_lc_username',
  lcEndpoint: 'leettrack_lc_endpoint',
  lcCustomUrl: 'leettrack_lc_custom_url',
  lcEnrich: 'leettrack_lc_enrich_v1',
  lcProfile: 'leettrack_lc_profile_v1',
} as const;

export const GIST_FILENAME = 'leettrack-questions.json';
export const GITHUB_API_BASE = 'https://api.github.com/gists';

export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
export const STATUSES: QuestionStatus[] = ['Solved', 'Attempted', 'To Revisit'];
export const SOLVE_QUALITIES: SolveQuality[] = ['Solo', 'With Hint', 'Looked at Solution'];

export const DIFFICULTY_RANK: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

export const TARGET_MINUTES: Record<Difficulty, number> = {
  Easy: 15,
  Medium: 25,
  Hard: 45,
};

export const LANGUAGES: CodeLanguage[] = [
  'Python',
  'C++',
  'Java',
  'JavaScript',
  'TypeScript',
  'Go',
  'Rust',
  'SQL',
  'Other',
];

export const SUGGESTED_TOPICS: string[] = [
  'Array',
  'String',
  'Hash Table',
  'Linked List',
  'Stack',
  'Queue',
  'Tree',
  'Binary Tree',
  'Binary Search Tree',
  'Graph',
  'Heap (Priority Queue)',
  'Trie',
  'Dynamic Programming',
  'Greedy',
  'Bit Manipulation',
  'Math',
  'Matrix',
  'Sorting',
  'Recursion',
  'Union Find',
  'Segment Tree',
  'Design',
  'SQL',
];

export const SUGGESTED_PATTERNS: string[] = [
  'Two Pointers',
  'Sliding Window',
  'Fast & Slow Pointers',
  'Binary Search',
  'Binary Search on Answer',
  'Prefix Sum',
  'Difference Array',
  'Monotonic Stack',
  'Monotonic Queue',
  'Hash Map Lookup',
  'BFS / Level Order',
  'DFS / Traversal',
  'Topological Sort',
  'Union-Find (DSU)',
  'Shortest Path / Dijkstra',
  'Backtracking / Subsets',
  'Intervals / Merge',
  'Cyclic Sort',
  'In-place Reversal',
  'Top K Elements',
  'Two Heaps',
  'K-way Merge',
  "Kadane's Algorithm",
  '0/1 Knapsack',
  'Unbounded Knapsack',
  'LCS / Edit Distance DP',
  'Bitmask DP',
  'Tree DP',
  'Sweep Line',
  'Divide & Conquer',
  'Greedy Choice',
  'Hash Map + Doubly Linked List',
];

export const SUGGESTED_COMPANIES: string[] = [
  'Google',
  'Amazon',
  'Meta',
  'Microsoft',
  'Apple',
  'Netflix',
  'Bloomberg',
  'Uber',
  'Adobe',
  'Stripe',
];

export const SUGGESTED_SHEETS: string[] = [
  'Blind 75',
  'NeetCode 150',
  'Grind 75',
  'Top Interview 150',
  'Striver SDE',
  'LeetCode 75',
];

export const ACRONYMS = new Set([
  'LRU', 'LFU', 'BST', 'DFS', 'BFS', 'IP', 'DNA', 'XOR', 'SQL',
  'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'API', 'URL',
  'HTML', 'JSON', 'RGB', 'GCD', 'LCM', 'LIS', 'LCS', 'DAG', 'MST',
]);
