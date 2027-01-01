import { useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Code2, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  DIFFICULTIES,
  LANGUAGES,
  SOLVE_QUALITIES,
  STATUSES,
  SUGGESTED_COMPANIES,
  SUGGESTED_PATTERNS,
  SUGGESTED_SHEETS,
  SUGGESTED_TOPICS,
} from '../constants/presets';
import type {
  Approach,
  CodeLanguage,
  Difficulty,
  Question,
  QuestionStatus,
  SolveQuality,
} from '../types/question';
import { extractTitleFromLeetCodeUrl, generateId, renderMarkdown } from '../utils/format';
import { inferPatterns } from '../utils/patternDetector';
import { Badge, Button, Card, difficultyToBadgeVariant, Input, Select, Tabs, TagInput, TextArea, useToast } from './ui';

interface QuestionFormViewProps {
  initial?: Question | null;
  allTopics: string[];
  allPatterns: string[];
  onSave: (question: Question) => void;
  onCancel: () => void;
}

export function QuestionFormView({ initial, allTopics, allPatterns, onSave, onCancel }: QuestionFormViewProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(initial);

  const [title, setTitle] = useState(initial?.title || '');
  const [number, setNumber] = useState(initial?.number ? String(initial.number) : '');
  const [url, setUrl] = useState(initial?.url || '');
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty || 'Medium');
  const [status, setStatus] = useState<QuestionStatus>(initial?.status || 'Solved');
  const [solveQuality, setSolveQuality] = useState<SolveQuality>(initial?.solveQuality || 'Solo');
  const [attempts, setAttempts] = useState(String(initial?.attempts ?? 1));
  const [timeMinutes, setTimeMinutes] = useState(
    initial?.timeSpentSec ? String(Math.round(initial.timeSpentSec / 60)) : '',
  );
  const [topics, setTopics] = useState<string[]>(initial?.topics || []);
  const [patterns, setPatterns] = useState<string[]>(initial?.patterns || []);
  const [companies, setCompanies] = useState<string[]>(initial?.companies || []);
  const [sheets, setSheets] = useState<string[]>(initial?.sheets || []);
  const [notes, setNotes] = useState(initial?.notes || '');
  const [notesTab, setNotesTab] = useState<'write' | 'preview'>('write');
  const [approaches, setApproaches] = useState<Approach[]>(
    initial?.approaches && initial.approaches.length > 0 ? initial.approaches : [],
  );

  const topicSuggestions = useMemo(
    () => Array.from(new Set([...SUGGESTED_TOPICS, ...allTopics])),
    [allTopics],
  );
  const patternSuggestions = useMemo(
    () => Array.from(new Set([...SUGGESTED_PATTERNS, ...allPatterns])),
    [allPatterns],
  );

  const handleUrlBlur = () => {
    if (!title.trim() && url.includes('leetcode.com/problems/')) {
      const guessed = extractTitleFromLeetCodeUrl(url);
      if (guessed) {
        setTitle(guessed);
        const inferred = inferPatterns(guessed, topics, patterns);
        if (inferred.length > patterns.length) setPatterns(inferred);
      }
    }
  };

  const handleAutoDetectPatterns = () => {
    const inferred = inferPatterns(title, topics, patterns);
    if (inferred.length === patterns.length) {
      showToast('No new patterns detected from title/topics yet.', 'info');
      return;
    }
    const added = inferred.length - patterns.length;
    setPatterns(inferred);
    showToast(`Auto-tagged ${added} pattern${added === 1 ? '' : 's'}!`);
  };

  const addApproach = () => {
    setApproaches((prev) => [
      ...prev,
      {
        id: generateId('app'),
        name: prev.length === 0 ? 'Optimal Approach' : `Approach ${prev.length + 1}`,
        language: 'Python',
        timeComplexity: '',
        spaceComplexity: '',
        notes: '',
        code: '',
      },
    ]);
  };

  const updateApproach = (id: string, patch: Partial<Approach>) => {
    setApproaches((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeApproach = (id: string) => {
    setApproaches((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter a problem title.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const nextRev = initial?.nextReviewAt || new Date(Date.now() + 3 * 86_400_000).toISOString();
    const parsedTimeSec = timeMinutes ? Math.max(0, Math.round(Number(timeMinutes) * 60)) : initial?.timeSpentSec || 0;

    const finalPatterns = inferPatterns(title.trim(), topics, patterns);

    const record: Question = {
      id: initial?.id || generateId('q'),
      number: number.trim() ? Number(number) : null,
      title: title.trim(),
      url: url.trim(),
      difficulty,
      status,
      solveQuality,
      attempts: Math.max(1, Number(attempts) || 1),
      timeSpentSec: parsedTimeSec,
      topics,
      patterns: finalPatterns,
      tags: [...topics],
      companies,
      sheets,
      notes,
      approaches,
      nextReviewAt: nextRev,
      intervalDays: initial?.intervalDays ?? 3,
      easeFactor: initial?.easeFactor ?? 2.5,
      reviewCount: initial?.reviewCount ?? 0,
      lastReviewedAt: initial?.lastReviewedAt ?? null,
      reviewHistory: initial?.reviewHistory ?? [],
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    };

    onSave(record);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onCancel} leftIcon={<ArrowLeft className="w-4 h-4" />}>
          Back to Questions
        </Button>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {isEditing ? 'Edit Question' : 'Add LeetCode Question'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card padding="lg" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <Input
              label="LeetCode URL"
              placeholder="https://leetcode.com/problems/lru-cache/"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={handleUrlBlur}
              wrapperClassName="sm:col-span-9"
              helperText="Paste a LeetCode URL to auto-fill the title."
            />
            <Input
              label="Problem #"
              type="number"
              placeholder="146"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              wrapperClassName="sm:col-span-3"
            />
          </div>

          <Input
            label="Title *"
            placeholder="e.g. LRU Cache"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="lg:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Difficulty</label>
              <div className="flex items-center gap-2">
                {DIFFICULTIES.map((diff) => (
                  <Badge
                    key={diff}
                    variant={difficultyToBadgeVariant(diff)}
                    active={difficulty === diff}
                    onClick={() => setDifficulty(diff)}
                    className="flex-1 justify-center py-2 text-xs"
                  >
                    {diff}
                  </Badge>
                ))}
              </div>
            </div>

            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as QuestionStatus)}
              options={STATUSES.map((s) => ({ value: s, label: s }))}
            />

            <Select
              label="Solve Quality"
              value={solveQuality}
              onChange={(e) => setSolveQuality(e.target.value as SolveQuality)}
              options={SOLVE_QUALITIES.map((q) => ({ value: q, label: q }))}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Attempts"
                type="number"
                min={1}
                value={attempts}
                onChange={(e) => setAttempts(e.target.value)}
              />
              <Input
                label="Mins"
                type="number"
                min={0}
                placeholder="25"
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(e.target.value)}
              />
            </div>
          </div>
        </Card>

        {/* Categorization: Topics, Patterns, Companies, Sheets */}
        <Card padding="lg" className="space-y-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Tags — Topics &amp; Patterns
          </h2>

          <TagInput
            label="Topics (Data Structures & Domains)"
            values={topics}
            onChange={setTopics}
            suggestions={topicSuggestions}
            variant="topic"
            placeholder="e.g. Array, Hash Table, Tree, Graph..."
            helperText="Automatically synced from LeetCode topicTags when using Full History Sync or enrichment."
          />

          <TagInput
            label="Patterns (Algorithmic Techniques)"
            values={patterns}
            onChange={setPatterns}
            suggestions={patternSuggestions}
            variant="pattern"
            placeholder="e.g. Sliding Window, Two Pointers, Monotonic Stack..."
            headerAction={
              <Button
                variant="outline"
                size="xs"
                onClick={handleAutoDetectPatterns}
                leftIcon={<Sparkles className="w-3 h-3 text-violet-500" />}
              >
                Auto-detect
              </Button>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <TagInput
              label="Companies"
              values={companies}
              onChange={setCompanies}
              suggestions={SUGGESTED_COMPANIES}
              variant="company"
              placeholder="e.g. Google, Amazon..."
            />
            <TagInput
              label="Study Sheets / Lists"
              values={sheets}
              onChange={setSheets}
              suggestions={SUGGESTED_SHEETS}
              variant="sheet"
              placeholder="e.g. Blind 75, NeetCode 150..."
            />
          </div>
        </Card>

        {/* Notes */}
        <Card padding="lg" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Notes &amp; Intuition (Markdown)</h2>
            <Tabs
              activeId={notesTab}
              onChange={(id) => setNotesTab(id as 'write' | 'preview')}
              items={[
                { id: 'write', label: 'Write' },
                { id: 'preview', label: 'Preview' },
              ]}
            />
          </div>

          {notesTab === 'write' ? (
            <TextArea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key insight, edge cases, pitfalls to avoid..."
            />
          ) : (
            <div
              className="markdown-preview min-h-[120px] p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200"
              dangerouslySetInnerHTML={{
                __html: notes.trim()
                  ? renderMarkdown(notes)
                  : '<p class="text-slate-400">Nothing to preview yet.</p>',
              }}
            />
          )}
        </Card>

        {/* Code Approaches */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-500" />
              Solution Approaches ({approaches.length})
            </h2>
            <Button variant="outline" size="sm" onClick={addApproach} leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Add Approach
            </Button>
          </div>

          {approaches.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Optionally store brute force, optimized, and alternative solutions with time/space complexity.
            </p>
          ) : (
            <div className="space-y-4">
              {approaches.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex flex-wrap items-end gap-2.5">
                    <Input
                      label="Approach Name"
                      value={app.name}
                      onChange={(e) => updateApproach(app.id, { name: e.target.value })}
                      wrapperClassName="flex-1 min-w-[160px]"
                    />
                    <Select
                      label="Language"
                      value={app.language}
                      onChange={(e) => updateApproach(app.id, { language: e.target.value as CodeLanguage })}
                      options={LANGUAGES.map((l) => ({ value: l, label: l }))}
                      wrapperClassName="w-32"
                    />
                    <Input
                      label="Time"
                      placeholder="O(n)"
                      value={app.timeComplexity}
                      onChange={(e) => updateApproach(app.id, { timeComplexity: e.target.value })}
                      wrapperClassName="w-28"
                    />
                    <Input
                      label="Space"
                      placeholder="O(1)"
                      value={app.spaceComplexity}
                      onChange={(e) => updateApproach(app.id, { spaceComplexity: e.target.value })}
                      wrapperClassName="w-28"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeApproach(app.id)}
                      className="text-rose-500 mb-0.5"
                      title="Remove approach"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <TextArea
                    label="Code"
                    rows={6}
                    value={app.code}
                    onChange={(e) => updateApproach(app.id, { code: e.target.value })}
                    placeholder="Paste your solution code here..."
                    className="font-mono text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="flex items-center justify-end gap-2 pb-8">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg">
            {isEditing ? 'Save Changes' : 'Add Question'}
          </Button>
        </div>
      </form>
    </div>
  );
}
