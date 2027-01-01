import { useRef, useState } from 'react';
import { Database, Download, Trash2, Upload } from 'lucide-react';
import { normalizeQuestion, parseCsvQuestions, questionsToCsv } from '../services/storage';
import type { Question } from '../types/question';
import { downloadFile } from '../utils/format';
import { Button, ConfirmModal, Modal, TextArea, useToast } from './ui';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
  questions: Question[];
  onImport: (items: Question[], mode: 'merge' | 'replace') => void;
  onClearAll: () => void;
}

export function DataModal({ open, onClose, questions, onImport, onClearAll }: DataModalProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [csvText, setCsvText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExportJson = () => {
    downloadFile(
      JSON.stringify(questions, null, 2),
      `leettrack-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
    showToast(`Exported ${questions.length} question(s) as JSON`);
  };

  const handleExportCsv = () => {
    downloadFile(
      questionsToCsv(questions),
      `leettrack-backup-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv',
    );
    showToast(`Exported ${questions.length} question(s) as CSV`);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const parsed = parseCsvQuestions(text);
        if (parsed.length === 0) throw new Error('No rows found in CSV');
        onImport(parsed, 'merge');
      } else {
        const raw = JSON.parse(text);
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw.questions) ? raw.questions : [];
        if (arr.length === 0) throw new Error('No question array found in JSON');
        onImport(
          arr.map((item: Record<string, unknown>) => normalizeQuestion(item)),
          'merge',
        );
      }
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import file', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleImportCsvText = () => {
    if (!csvText.trim()) {
      showToast('Paste CSV rows first.', 'error');
      return;
    }
    const parsed = parseCsvQuestions(csvText);
    if (parsed.length === 0) {
      showToast('Could not parse any rows from CSV.', 'error');
      return;
    }
    onImport(parsed, 'merge');
    setCsvText('');
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Import & Export Data"
        subtitle={`${questions.length} question(s) stored in this browser`}
        icon={<Database className="w-4 h-4" />}
        maxWidth="lg"
      >
        <div className="space-y-5">
          {/* Export */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Export</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="outline" onClick={handleExportJson} leftIcon={<Download className="w-4 h-4" />}>
                Export JSON
              </Button>
              <Button variant="outline" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
                Export CSV
              </Button>
            </div>
          </div>

          {/* Import File */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Import JSON / CSV File</h3>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => fileRef.current?.click()}
              leftIcon={<Upload className="w-4 h-4" />}
            >
              Choose JSON or CSV file to merge
            </Button>
          </div>

          {/* Bulk CSV Paste */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <TextArea
              label="Bulk Import CSV (Paste rows)"
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'Number,Title,URL,Difficulty,Status,Quality,Topics,Patterns\n1,Two Sum,https://leetcode.com/problems/two-sum/,Easy,Solved,Solo,Array; Hash Table,Hash Map Lookup'}
              className="font-mono text-[11px]"
            />
            <Button variant="primary" size="sm" onClick={handleImportCsvText}>
              Import CSV Rows
            </Button>
          </div>

          {/* Danger Zone */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Clear all locally stored questions.
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-rose-500"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => setConfirmClear(true)}
            >
              Clear All
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearAll();
          onClose();
        }}
        title="Clear all questions?"
        description="This will remove all locally stored questions from this browser. Export a JSON backup first if you might need them."
        confirmLabel="Clear Everything"
      />
    </>
  );
}
