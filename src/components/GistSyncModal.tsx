import { useEffect, useState } from 'react';
import { Cloud, CloudOff, ExternalLink, RefreshCw } from 'lucide-react';
import { createGist, isGistConnected } from '../services/gistApi';
import type { GistConfig, Question } from '../types/question';
import { formatRelativeDate } from '../utils/format';
import { Badge, Button, Input, Modal, useToast } from './ui';

interface GistSyncModalProps {
  open: boolean;
  onClose: () => void;
  config: GistConfig;
  questions: Question[];
  onSaveConfig: (cfg: GistConfig) => void;
  onPullSync: (cfg: GistConfig) => Promise<void>;
  onDisconnect: () => void;
}

export function GistSyncModal({
  open,
  onClose,
  config,
  questions,
  onSaveConfig,
  onPullSync,
  onDisconnect,
}: GistSyncModalProps) {
  const { showToast } = useToast();
  const [token, setToken] = useState(config.token);
  const [gistId, setGistId] = useState(config.gistId);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setToken(config.token);
      setGistId(config.gistId);
    }
  }, [open, config]);

  const connected = isGistConnected(config);

  const handleConnect = async () => {
    if (!token.trim()) {
      showToast('Please enter a GitHub Personal Access Token (gist scope).', 'error');
      return;
    }
    setLoading(true);
    try {
      let id = gistId.trim();
      if (!id) {
        id = await createGist(token.trim(), questions);
        showToast(`Created private Gist (${id.slice(0, 8)}...)`);
      }
      const nextCfg: GistConfig = {
        token: token.trim(),
        gistId: id,
        lastSynced: new Date().toISOString(),
      };
      onSaveConfig(nextCfg);
      await onPullSync(nextCfg);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'GitHub Gist connection failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Private GitHub Gist Sync"
      subtitle="Sync your questions across devices using your own private Gist"
      icon={connected ? <Cloud className="w-4 h-4 text-emerald-500" /> : <CloudOff className="w-4 h-4" />}
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
          <span className="font-medium text-slate-600 dark:text-slate-300">Status</span>
          <div className="flex items-center gap-2">
            <Badge variant={connected ? 'solved' : 'neutral'}>
              {connected ? 'Connected' : 'Not Connected'}
            </Badge>
            {connected && (
              <span className="text-[11px] text-slate-400">
                {formatRelativeDate(config.lastSynced)}
              </span>
            )}
          </div>
        </div>

        <Input
          label="GitHub Personal Access Token (gist scope)"
          type="password"
          placeholder="ghp_xxxxxxxxxxxx"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          helperText="Stored only in your browser localStorage and sent only to api.github.com."
        />

        <Input
          label="Gist ID (leave blank to auto-create)"
          placeholder="Optional existing Gist ID"
          value={gistId}
          onChange={(e) => setGistId(e.target.value)}
        />

        <a
          href="https://github.com/settings/tokens/new?scopes=gist&description=LeetTrack"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-indigo-500 hover:underline"
        >
          Create a token with gist scope <ExternalLink className="w-3 h-3" />
        </a>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          {connected ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-rose-500"
              onClick={() => {
                onDisconnect();
                onClose();
              }}
            >
              Disconnect
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {connected && (
              <Button
                variant="outline"
                size="sm"
                loading={loading}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await onPullSync(config);
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Sync Now
              </Button>
            )}
            <Button variant="primary" size="sm" loading={loading} onClick={handleConnect}>
              {connected ? 'Update & Sync' : 'Connect Gist'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
