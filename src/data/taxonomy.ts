export const COMMON_TOPICS: string[] = [
  'Array',
  'Hash Table',
  'String',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stack',
  'Monotonic Stack',
  'Queue',
  'Tree',
  'Binary Tree',
  'Binary Search Tree',
  'Graph',
  'Depth-First Search',
  'Breadth-First Search',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Heap (Priority Queue)',
  'Trie',
  'Union Find',
  'Topological Sort',
  'Bit Manipulation',
  'Math',
  'Prefix Sum',
  'Matrix',
  'Intervals',
  'Sorting',
  'Divide and Conquer',
  'Design',
  'Recursion',
];

export interface PatternMeta {
  name: string;
  description: string;
}

export const COMMON_PATTERNS: PatternMeta[] = [
  { name: 'Hash Map Lookup', description: 'Use a map/set for O(1) complement or frequency checks.' },
  { name: 'Two Pointers', description: 'Walk inward or in tandem across sorted arrays/strings.' },
  { name: 'Sliding Window', description: 'Maintain a dynamic contiguous subarray or substring window.' },
  { name: 'Fast & Slow Pointers', description: 'Floyd cycle detection or midpoint finding in sequences.' },
  { name: 'Prefix Sum', description: 'Precompute cumulative sums for O(1) range queries.' },
  { name: 'Binary Search', description: 'Halve a monotonic search space (index or answer).' },
  { name: 'Monotonic Stack', description: 'Track next greater/smaller elements in linear time.' },
  { name: 'Linked List Reversal', description: 'In-place pointer rewiring for lists and sublists.' },
  { name: 'Tree DFS', description: 'Pre/in/post-order recursion carrying state or return values.' },
  { name: 'Tree BFS', description: 'Level-by-level queue traversal of trees or graphs.' },
  { name: 'Graph Traversal', description: 'DFS/BFS over adjacency lists, grids, or implicit graphs.' },
  { name: 'Topological Sort', description: 'Order DAG dependencies using Kahn’s BFS or DFS.' },
  { name: 'Union Find', description: 'Disjoint set union for connected components and cycles.' },
  { name: 'Backtracking', description: 'Explore decision trees with choose / explore / unchoose.' },
  { name: '1D Dynamic Programming', description: 'Tabulate or memoize linear subproblem transitions.' },
  { name: '2D Dynamic Programming', description: 'Grid, string alignment, or knapsack state tables.' },
  { name: 'Intervals', description: 'Sort by start/end to merge, intersect, or schedule ranges.' },
  { name: 'Top K / Heap', description: 'Maintain k-extremes or merge sorted streams via heap.' },
  { name: 'Greedy', description: 'Commit to the locally optimal choice proven globally safe.' },
  { name: 'Trie', description: 'Prefix tree for word dictionaries and prefix matching.' },
  { name: 'Bit Manipulation', description: 'XOR, shifts, and masks for compact O(1) space tricks.' },
  { name: 'Divide & Conquer', description: 'Split into independent halves and merge results.' },
  { name: 'LRU / Data Structure Design', description: 'Combine structures (e.g. map + DLL) for O(1) ops.' },
];

export const PATTERN_NAMES: string[] = COMMON_PATTERNS.map((p) => p.name);

export const LANGUAGES = [
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'Go',
  'Rust',
  'JavaScript',
];

const TOPIC_TO_PATTERN_RULES: Array<{ match: string[]; pattern: string }> = [
  { match: ['Sliding Window'], pattern: 'Sliding Window' },
  { match: ['Two Pointers'], pattern: 'Two Pointers' },
  { match: ['Prefix Sum'], pattern: 'Prefix Sum' },
  { match: ['Binary Search'], pattern: 'Binary Search' },
  { match: ['Monotonic Stack'], pattern: 'Monotonic Stack' },
  { match: ['Topological Sort'], pattern: 'Topological Sort' },
  { match: ['Union Find'], pattern: 'Union Find' },
  { match: ['Backtracking'], pattern: 'Backtracking' },
  { match: ['Heap (Priority Queue)'], pattern: 'Top K / Heap' },
  { match: ['Greedy'], pattern: 'Greedy' },
  { match: ['Trie'], pattern: 'Trie' },
  { match: ['Bit Manipulation'], pattern: 'Bit Manipulation' },
  { match: ['Divide and Conquer'], pattern: 'Divide & Conquer' },
];

export function inferPatterns(title: string, topics: string[]): string[] {
  const inferred = new Set<string>();
  const lowerTitle = title.toLowerCase();
  const topicSet = new Set(topics.map((t) => t.toLowerCase()));

  for (const rule of TOPIC_TO_PATTERN_RULES) {
    if (rule.match.some((t) => topicSet.has(t.toLowerCase()))) {
      inferred.add(rule.pattern);
    }
  }

  // Title & combined topic heuristics
  if (lowerTitle.includes('lru') || lowerTitle.includes('lfu') || (topicSet.has('design') && topicSet.has('hash table'))) {
    inferred.add('LRU / Data Structure Design');
  }
  if (lowerTitle.includes('interval') || lowerTitle.includes('meeting room') || lowerTitle.includes('merge interval')) {
    inferred.add('Intervals');
  }
  if (lowerTitle.includes('reverse') && topicSet.has('linked list')) {
    inferred.add('Linked List Reversal');
  }
  if (
    topicSet.has('linked list') &&
    (lowerTitle.includes('cycle') || lowerTitle.includes('middle') || lowerTitle.includes('duplicate'))
  ) {
    inferred.add('Fast & Slow Pointers');
  }
  if (
    lowerTitle.includes('temperature') ||
    lowerTitle.includes('histogram') ||
    lowerTitle.includes('valid parentheses') ||
    lowerTitle.includes('next greater')
  ) {
    inferred.add('Monotonic Stack');
  }
  if (topicSet.has('hash table') && !inferred.has('Sliding Window') && !inferred.has('LRU / Data Structure Design')) {
    inferred.add('Hash Map Lookup');
  }
  if (topicSet.has('breadth-first search') && (topicSet.has('tree') || topicSet.has('binary tree'))) {
    inferred.add('Tree BFS');
  }
  if (topicSet.has('depth-first search') && (topicSet.has('tree') || topicSet.has('binary tree'))) {
    inferred.add('Tree DFS');
  }
  if (
    (topicSet.has('depth-first search') || topicSet.has('breadth-first search') || topicSet.has('graph')) &&
    !topicSet.has('tree') &&
    !topicSet.has('binary tree')
  ) {
    inferred.add('Graph Traversal');
  }
  if (topicSet.has('dynamic programming')) {
    const is2D =
      topicSet.has('matrix') ||
      lowerTitle.includes('grid') ||
      lowerTitle.includes('subsequence') ||
      lowerTitle.includes('edit distance') ||
      lowerTitle.includes('path') ||
      lowerTitle.includes('knapsack');
    inferred.add(is2D ? '2D Dynamic Programming' : '1D Dynamic Programming');
  }
  if (inferred.size === 0 && topicSet.has('array') && topicSet.has('sorting')) {
    inferred.add('Two Pointers');
  }

  return Array.from(inferred).slice(0, 3);
}
