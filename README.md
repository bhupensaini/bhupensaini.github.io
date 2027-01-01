# LeetTrack

A React + TypeScript + Tailwind CSS tracker for LeetCode problems you have solved. Tag every problem by **difficulty**, **topics**, and **DSA patterns**, sync recent accepted submissions directly from a public LeetCode account, and manage your library with reusable UI components.

## Features

- **Reusable Common UI Library (`src/components/ui/`)** — `Button`, `Badge`, `Card` (with `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `Input`, `Select`, `Textarea`, `Modal`, `Drawer`, `EmptyState`, `StatCard`, `ProgressBar`, `StackedProgressBar`, `Tabs`, `TagInput`, `ConfirmDialog`, and `ToastContainer`.
- **Three-Layer Tagging** — Organize questions by **Difficulty** (`Easy`, `Medium`, `Hard`), **Topics** (e.g., `Array`, `Hash Table`, `Sliding Window`, `Graph`), and **Patterns** (e.g., `Two Pointers`, `Monotonic Stack`, `LRU / Data Structure Design`, `1D/2D Dynamic Programming`).
- **LeetCode Account Sync** — Enter a public LeetCode username to fetch solved counts and recent accepted submissions. Requests route through Vite's `/api/leetcode` proxy to `https://leetcode.com/graphql` (avoiding CORS during local dev/preview), with a fallback to the public `alfa-leetcode-api` endpoint when the proxy is unavailable. Existing notes, code snippets, confidence scores, and custom tags are preserved on merge.
- **Auto-fill & Bulk Import** — Paste a single LeetCode URL/slug inside **Add Question** to auto-fetch metadata, or bulk-import older problems beyond LeetCode's public 20-submission cap.
- **Patterns & Topics Analytics** — Inspect solved counts, Easy/Medium/Hard distributions, revision counts, and average confidence per pattern or topic. Click any card to filter the questions list.
- **Persistence & Backup** — Automatic `localStorage` persistence with JSON/CSV export and JSON import.

## Project Structure

```text
src/
├── components/
│   ├── ui/                 # Common reusable UI primitives
│   ├── layout/Navbar.tsx   # Top navigation & theme toggle
│   ├── questions/          # FilterBar, Table, CardGrid, FormModal, DetailDrawer
│   ├── taxonomy/           # Patterns & Topics analytics view
│   └── sync/               # LeetCode sync, bulk import & backup view
├── data/
│   ├── taxonomy.ts         # Curated topics, patterns & inference rules
│   └── sampleQuestions.ts  # Starter sample dataset
├── services/
│   ├── leetcodeSync.ts     # GraphQL proxy client, fallback API & merge logic
│   └── storage.ts          # localStorage & JSON/CSV helpers
├── lib/utils.ts            # Classname, slug, date & download helpers
└── types/question.ts       # Shared TypeScript interfaces
```

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

> **Note:** LeetCode's unauthenticated public GraphQL endpoint returns a user's 20 most recent accepted submissions. Use **Bulk Import by URL or Slug** or **JSON Import** in the **Sync** view to bring in older solved problems.
