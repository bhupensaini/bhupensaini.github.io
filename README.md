# LeetTrack

A React + TypeScript + Tailwind CSS tracker for LeetCode problems with **Difficulty**, **Topic**, and **Pattern** tags, **LeetCode account sync**, **SM-2 spaced repetition review**, **analytics**, and optional **private GitHub Gist sync**.

## Features

- **Tagging by Difficulty, Topics & Patterns**: Filter and organize every question by `Easy` / `Medium` / `Hard`, CS domains & data structures (**Topics**), and algorithmic techniques (**Patterns**). Includes automatic pattern detection from LeetCode topics and problem titles.
- **LeetCode Account Sync**:
  - **Quick Sync**: Fetch recent accepted submissions and account totals by username via public LeetCode proxies (`alfa-leetcode-api` → `faisalshohag` fallback, or a custom URL), with optional topic & difficulty enrichment.
  - **Full History Bookmarklet**: Run directly on `leetcode.com` while logged in to fetch *all* solved problems with official `topicTags` and difficulty via GraphQL.
  - **Paste / Import JSON & CSV**: Merge backups or bookmarklet exports cleanly without duplicates.
- **Reusable Common UI Library**: Built on composable primitives under `src/components/ui/` (`Button`, `Badge`, `Card`, `Input`, `TextArea`, `Select`, `SearchInput`, `TagInput`, `Modal`, `ConfirmModal`, `Tabs`, `StatCard`, `EmptyState`, `ProgressBar`, `Toast`).
- **Spaced Repetition (SM-2) & Practice Timer**: Track review intervals (`Again` / `Hard` / `Good` / `Easy`) and pick random problems with a stopwatch.
- **Analytics**: Difficulty bars, top Topics, top Patterns, and 28-day activity heatmap.
- **Backwards-Compatible Storage**: Preserves `localStorage` keys (`leettrack_questions_v1`) and private GitHub Gist format (`leettrack-questions.json`) from the original single-file LeetTrack app.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## GitHub Pages Deployment

This repo includes `.github/workflows/deploy.yml` to automatically build and deploy `dist/` to GitHub Pages on push to `main`. In repository **Settings → Pages**, set **Source** to **GitHub Actions**.
