import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { fetchTokenStats } from '../services/hackclubApi';
import { useAppStore } from '../store/useAppStore';

export const SettingsModal: React.FC = () => {
  const {
    settingsOpen,
    setSettingsOpen,
    settings,
    updateSettings,
    stats,
    health,
    refreshStatsAndHealth,
    clearAllChats,
  } = useAppStore();

  const [apiKeyInput, setApiKeyInput] = useState(settings.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  React.useEffect(() => {
    if (settingsOpen) {
      setApiKeyInput(settings.apiKey);
      setTestResult(null);
      setConfirmClear(false);
    }
  }, [settingsOpen, settings.apiKey]);

  if (!settingsOpen) return null;

  const openDashboard = () => {
    const url = 'https://ai.hackclub.com/dashboard';
    if (window.electronAPI) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSaveAndTest = async () => {
    const trimmed = apiKeyInput.trim();
    updateSettings({ apiKey: trimmed });
    if (!trimmed) {
      setTestResult({ ok: false, msg: 'API key cleared.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const s = await fetchTokenStats(trimmed);
      setTestResult({
        ok: true,
        msg: `Connected! Total requests: ${s.totalRequests.toLocaleString()}, Total tokens: ${s.totalTokens.toLocaleString()}`,
      });
      await refreshStatsAndHealth();
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Failed to verify API key',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display text-lg">Hack Club AI Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 space-y-6">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Hack Club AI API Key
              </label>
              <button
                type="button"
                onClick={openDashboard}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-rose-400"
              >
                Get key from dashboard
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="sk-hc-v1-..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 py-2 pl-3.5 pr-10 font-mono text-sm outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSaveAndTest}
                disabled={testing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white !text-slate-900  hover:bg-cyan-400 disabled:opacity-50 transition"
              >
                {testing && <RefreshCw className="h-4 w-4 animate-spin" />}
                Save & Verify
              </button>
            </div>

            <p className="text-xs text-zinc-500">
              Endpoint: <span className="font-mono">https://ai.hackclub.com/proxy/v1</span>. Stored locally in your Windows user data folder.
            </p>

            {testResult && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                  testResult.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                    : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{testResult.msg}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Default Global System Prompt
            </label>
            <textarea
              value={settings.systemPrompt}
              onChange={(e) => updateSettings({ systemPrompt: e.target.value })}
              rows={3}
              placeholder="Applied to newly created chats..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-cyan-400" />
                  Hack Club AI Health
                </span>
                <button
                  type="button"
                  onClick={() => refreshStatsAndHealth()}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
              {health ? (
                <div className="space-y-1 text-xs text-zinc-500">
                  <div className="flex justify-between">
                    <span>Overall</span>
                    <span
                      className={`font-semibold ${
                        health.status === 'up' ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    >
                      {health.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>OpenRouter (Chat/Img)</span>
                    <span>{health.openRouter ? 'OK' : 'Down'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mistral (OCR)</span>
                    <span>{health.mistral ? 'OK' : 'Down'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Exa (Web Search)</span>
                    <span>{health.exa ? 'OK' : 'Down'}</span>
                  </div>
                  {health.balanceRemaining !== undefined && (
                    <div className="flex justify-between pt-1 border-t border-zinc-200 dark:border-zinc-800">
                      <span>HCAI Pool Balance</span>
                      <span
                        className={`font-mono font-semibold ${
                          health.balanceRemaining > 0 ? 'text-emerald-500' : 'text-cyan-400'
                        }`}
                      >
                        ${health.balanceRemaining.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-zinc-500">Loading status...</div>
              )}
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Account Token Stats
              </div>
              {stats ? (
                <div className="space-y-1 text-xs text-zinc-500">
                  <div className="flex justify-between">
                    <span>Total Requests</span>
                    <span className="font-mono text-zinc-800 dark:text-zinc-200">
                      {stats.totalRequests.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Prompt Tokens</span>
                    <span className="font-mono text-zinc-800 dark:text-zinc-200">
                      {stats.totalPromptTokens.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Completion Tokens</span>
                    <span className="font-mono text-zinc-800 dark:text-zinc-200">
                      {stats.totalCompletionTokens.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Total Tokens</span>
                    <span className="font-mono text-zinc-900 dark:text-zinc-100">
                      {stats.totalTokens.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-500">
                  Add & verify your API key to view live usage stats.
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 pt-4">
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-cyan-400">Delete all local chats?</span>
                <button
                  type="button"
                  onClick={() => {
                    clearAllChats();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-medium text-white !text-slate-900"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg px-2 py-1 text-xs text-zinc-500"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-cyan-400  hover:bg-cyan-400/10 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Local Chat History
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-xl bg-zinc-200 bg-slate-800 px-4 py-1.5 text-xs font-medium hover:bg-zinc-300 dark:hover:bg-zinc-700 transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
