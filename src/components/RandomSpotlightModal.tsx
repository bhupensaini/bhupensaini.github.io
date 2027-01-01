import { useEffect, useState } from 'react';
import { ExternalLink, Layers, Pause, Play, RotateCcw, Shuffle, Tag } from 'lucide-react';
import type { Question } from '../types/question';
import { formatTimer } from '../utils/format';
import { Badge, Button, difficultyToBadgeVariant, Modal } from './ui';

interface RandomSpotlightModalProps {
  open: boolean;
  onClose: () => void;
  questions: Question[];
  onViewQuestion: (q: Question) => void;
}

export function RandomSpotlightModal({ open, onClose, questions, onViewQuestion }: RandomSpotlightModalProps) {
  const [picked, setPicked] = useState<Question | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);

  const pickRandom = () => {
    if (questions.length === 0) {
      setPicked(null);
      return;
    }
    const next = questions[Math.floor(Math.random() * questions.length)];
    setPicked(next);
    setElapsed(0);
    setRunning(false);
  };

  useEffect(() => {
    if (open) pickRandom();
    else setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Random Practice Spotlight"
      subtitle="Pick a problem and time yourself"
      icon={<Shuffle className="w-4 h-4" />}
      maxWidth="md"
    >
      {!picked ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
          No matching questions available to pick from.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5">
              <Badge variant={difficultyToBadgeVariant(picked.difficulty)}>{picked.difficulty}</Badge>
              <Badge variant="neutral">{picked.status}</Badge>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              {picked.number ? `#${picked.number} ` : ''}
              {picked.title}
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {picked.topics.slice(0, 4).map((t) => (
                <Badge key={t} variant="topic" icon={<Tag className="w-2.5 h-2.5" />}>
                  {t}
                </Badge>
              ))}
              {picked.patterns.slice(0, 3).map((p) => (
                <Badge key={p} variant="pattern" icon={<Layers className="w-2.5 h-2.5" />}>
                  {p}
                </Badge>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-3">
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {formatTimer(elapsed)}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={running ? 'outline' : 'primary'}
                size="sm"
                onClick={() => setRunning((r) => !r)}
                leftIcon={running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              >
                {running ? 'Pause' : 'Start Timer'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRunning(false);
                  setElapsed(0);
                }}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Reset
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={pickRandom} leftIcon={<Shuffle className="w-3.5 h-3.5" />}>
              Re-roll
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onClose();
                  onViewQuestion(picked);
                }}
              >
                Open Notes
              </Button>
              {picked.url && (
                <a
                  href={picked.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Solve
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
