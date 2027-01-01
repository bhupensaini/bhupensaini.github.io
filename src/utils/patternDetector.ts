import { uniqueStrings } from './format';

/**
 * Maps canonical LeetCode topic names to the algorithmic pattern(s) they represent.
 * Many users treat topics and patterns interchangeably; splitting them cleanly lets
 * the user filter both by CS domain/data structure (Topic) and technique (Pattern).
 */
const TOPIC_TO_PATTERN: Record<string, string[]> = {
  'two pointers': ['Two Pointers'],
  'sliding window': ['Sliding Window'],
  'binary search': ['Binary Search'],
  'prefix sum': ['Prefix Sum'],
  'monotonic stack': ['Monotonic Stack'],
  'monotonic queue': ['Monotonic Queue'],
  'backtracking': ['Backtracking / Subsets'],
  'breadth-first search': ['BFS / Level Order'],
  bfs: ['BFS / Level Order'],
  'depth-first search': ['DFS / Traversal'],
  dfs: ['DFS / Traversal'],
  'topological sort': ['Topological Sort'],
  'union find': ['Union-Find (DSU)'],
  'shortest path': ['Shortest Path / Dijkstra'],
  'divide and conquer': ['Divide & Conquer'],
  'line sweep': ['Sweep Line'],
  greedy: ['Greedy Choice'],
  'hash table': ['Hash Map Lookup'],
  'hash map': ['Hash Map Lookup'],
  'heap (priority queue)': ['Top K Elements'],
  heap: ['Top K Elements'],
  'bitmask': ['Bitmask DP'],
};

/**
 * Heuristic title keywords -> pattern tags.
 */
const TITLE_PATTERN_RULES: Array<{ test: RegExp; patterns: string[] }> = [
  { test: /\blru cache\b|\blfu cache\b/i, patterns: ['Hash Map + Doubly Linked List'] },
  { test: /\bsubarray sum\b|\brange sum\b|\bprefix\b/i, patterns: ['Prefix Sum'] },
  { test: /\bsliding window\b|\blongest substring\b|\bminimum window\b|\bpermutation in string\b/i, patterns: ['Sliding Window'] },
  { test: /\blinked list cycle\b|\bmiddle of the linked list\b|\bhappy number\b|\bfind the duplicate number\b/i, patterns: ['Fast & Slow Pointers'] },
  { test: /\breverse linked list\b|\breverse nodes\b|\bpalindrome linked list\b/i, patterns: ['In-place Reversal'] },
  { test: /\bmerge intervals\b|\binsert interval\b|\bnon-overlapping intervals\b|\bmeeting rooms\b/i, patterns: ['Intervals / Merge'] },
  { test: /\btop k\b|\bkth largest\b|\bkth smallest\b|\bk closest\b/i, patterns: ['Top K Elements'] },
  { test: /\bfind median from data stream\b|\bsliding window median\b/i, patterns: ['Two Heaps'] },
  { test: /\bmerge k sorted\b|\bsmallest range covering\b/i, patterns: ['K-way Merge'] },
  { test: /\bmaximum subarray\b|\bmaximum product subarray\b|\bkadane\b/i, patterns: ["Kadane's Algorithm"] },
  { test: /\bcoin change\b|\bcombination sum iv\b|\bperfect squares\b/i, patterns: ['Unbounded Knapsack'] },
  { test: /\bpartition equal subset\b|\btarget sum\b|\b0\/1 knapsack\b/i, patterns: ['0/1 Knapsack'] },
  { test: /\blongest common subsequence\b|\bedit distance\b|\bdistinct subsequences\b/i, patterns: ['LCS / Edit Distance DP'] },
  { test: /\bhouse robber iii\b|\bbinary tree maximum path sum\b|\bbinary tree cameras\b/i, patterns: ['Tree DP'] },
  { test: /\bcourse schedule\b|\balien dictionary\b|\bsequence reconstruction\b/i, patterns: ['Topological Sort'] },
  { test: /\bnetwork delay\b|\bcheapest flights\b|\bpath with minimum effort\b|\bswim in rising water\b/i, patterns: ['Shortest Path / Dijkstra'] },
  { test: /\bnumber of islands\b|\bredundant connection\b|\baccounts merge\b|\bgraph valid tree\b/i, patterns: ['Union-Find (DSU)'] },
  { test: /\bdaily temperatures\b|\bnext greater\b|\blargest rectangle in histogram\b|\btrapping rain water\b/i, patterns: ['Monotonic Stack'] },
  { test: /\bsliding window maximum\b/i, patterns: ['Monotonic Queue', 'Sliding Window'] },
  { test: /\bkoko eating\b|\bcapacity to ship\b|\bsplit array largest sum\b|\baggressive cows\b|\bminimum speed\b/i, patterns: ['Binary Search on Answer'] },
  { test: /\bfirst missing positive\b|\bmissing number\b|\bset mismatch\b/i, patterns: ['Cyclic Sort'] },
  { test: /\bsubsets\b|\bpermutations\b|\bcombinations\b|\bn-queens\b|\bword search\b/i, patterns: ['Backtracking / Subsets'] },
  { test: /\blevel order\b|\brotting oranges\b|\bword ladder\b|\b01 matrix\b/i, patterns: ['BFS / Level Order'] },
  { test: /\btwo sum\b|\b3sum\b|\b4sum\b|\bcontainer with most water\b|\bvalid palindrome\b/i, patterns: ['Two Pointers'] },
];

/**
 * Topics that are strictly algorithmic techniques on LeetCode can also be promoted to patterns
 * while keeping the topic tag clean.
 */
const PURE_PATTERN_TAGS = new Set([
  'two pointers',
  'sliding window',
  'monotonic stack',
  'monotonic queue',
  'prefix sum',
  'topological sort',
  'line sweep',
]);

export function inferPatterns(title: string, topics: string[], existingPatterns: string[] = []): string[] {
  const detected: string[] = [...existingPatterns];

  for (const topic of topics) {
    const key = topic.trim().toLowerCase();
    const mapped = TOPIC_TO_PATTERN[key];
    if (mapped) detected.push(...mapped);
  }

  for (const rule of TITLE_PATTERN_RULES) {
    if (rule.test.test(title)) {
      detected.push(...rule.patterns);
    }
  }

  return uniqueStrings(detected);
}

/**
 * Split legacy `tags` array into clean `topics` and inferred `patterns`.
 */
export function splitLegacyTags(
  title: string,
  legacyTags: string[],
  existingTopics?: string[],
  existingPatterns?: string[],
): { topics: string[]; patterns: string[] } {
  const rawTopics = existingTopics && existingTopics.length > 0
    ? [...existingTopics]
    : legacyTags.filter((t) => t !== 'synced-leetcode');

  const cleanedTopics = uniqueStrings(rawTopics);
  const autoPatterns = inferPatterns(title, cleanedTopics, existingPatterns || []);

  // Keep pure pattern tags in topics only if the user explicitly had them as topics,
  // so LeetCode topic filtering remains accurate while also surfacing them in Patterns.
  for (const tag of legacyTags) {
    if (PURE_PATTERN_TAGS.has(tag.trim().toLowerCase()) && !cleanedTopics.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      cleanedTopics.push(tag);
    }
  }

  return {
    topics: uniqueStrings(cleanedTopics),
    patterns: autoPatterns,
  };
}
