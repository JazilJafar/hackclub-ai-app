import React from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { PdfEngine, ReasoningEffort } from '../types';

const PRESETS = [
  { label: 'Default', prompt: '' },
  {
    label: 'Coding Pro',
    prompt: 'You are an expert software engineer. Provide clean, well-structured, production-ready code with concise explanations.',
  },
  {
    label: 'Concise',
    prompt: 'Be direct and concise. Use bullet points when helpful and avoid filler.',
  },
  {
    label: 'Tutor',
    prompt: 'Explain concepts step-by-step clearly for a student, using intuitive analogies and examples.',
  },
];

export const ParametersDrawer: React.FC = () => {
  const {
    paramsDrawerOpen,
    setParamsDrawerOpen,
    settings,
    updateSettings,
    chats,
    activeChatId,
    setActiveChatSystemPrompt,
  } = useAppStore();

  if (!paramsDrawerOpen) return null;

  const activeChat = chats.find((c) => c.id === activeChatId);
  const currentSystemPrompt = activeChat?.systemPrompt ?? settings.systemPrompt;

  return (
    <aside className="flex h-full w-[310px] shrink-0 flex-col border-l" style={{borderColor:'var(--app-border)',background:'var(--app-bg)'}}>
      <div className="flex items-center justify-between border-b px-4 py-3.5" style={{borderColor:'var(--app-border)'}}>
        <span className="font-display text-base">Parameters &amp; Prompt</span>
        <button
          type="button"
          onClick={() => setParamsDrawerOpen(false)}
              className="rounded-lg border p-1 transition"
              style={{color:'var(--app-muted)',borderColor:'transparent'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-10)';(e.currentTarget as HTMLElement).style.color='var(--app-accent)';}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="font-semibold text-zinc-700 dark:text-zinc-300">
              System Prompt (This Chat)
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setActiveChatSystemPrompt(p.prompt)}
                className="rounded-lg border p-1 py-1 text-[11px] hover:border-cyan-500/50 transition"
                style={{borderColor:'var(--app-border)',background:'var(--app-surface)',color:'var(--app-muted)'}}
              >
                {p.label}
              </button>
            ))}
          </div>
          <textarea
            value={currentSystemPrompt}
            onChange={(e) => setActiveChatSystemPrompt(e.target.value)}
            rows={4}
            placeholder="Instructions for how the AI should behave..."
            className="w-full rounded-xl p-2.5 text-xs outline-none"
          style={{border:'1px solid var(--app-border)',background:'var(--app-surface)',color:'var(--app-text)'}}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between">
            <label className="font-semibold text-zinc-700 dark:text-zinc-300">Temperature</label>
            <span className="font-mono text-zinc-500">{settings.temperature.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={settings.temperature}
            onChange={(e) => updateSettings({ temperature: parseFloat(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between">
            <label className="font-semibold text-zinc-700 dark:text-zinc-300">Top P</label>
            <span className="font-mono text-zinc-500">{settings.topP.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={settings.topP}
            onChange={(e) => updateSettings({ topP: parseFloat(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-semibold text-zinc-700 dark:text-zinc-300">
            Max Tokens (0 = model default)
          </label>
          <input
            type="number"
            min={0}
            max={131072}
            step={256}
            value={settings.maxTokens}
            onChange={(e) =>
              updateSettings({ maxTokens: Math.max(0, parseInt(e.target.value || '0', 10)) })
            }
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-cyan-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-semibold text-zinc-700 dark:text-zinc-300">
            Reasoning Effort (Supported Models)
          </label>
          <select
            value={settings.reasoningEffort}
            onChange={(e) =>
              updateSettings({ reasoningEffort: e.target.value as ReasoningEffort })
            }
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-cyan-500"
          >
            <option value="default">Model Default</option>
            <option value="none">None</option>
            <option value="minimal">Minimal</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="xhigh">Extra High</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-semibold text-zinc-700 dark:text-zinc-300">
            PDF Parser Engine
          </label>
          <select
            value={settings.pdfEngine}
            onChange={(e) => updateSettings({ pdfEngine: e.target.value as PdfEngine })}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-cyan-500"
          >
            <option value="auto">Auto (Native or Mistral OCR)</option>
            <option value="native">Native (Model Built-in)</option>
            <option value="mistral-ocr">Mistral OCR (Scanned / Images)</option>
            <option value="pdf-text">PDF Text (Fast / Text PDFs)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-semibold text-zinc-700 dark:text-zinc-300">
            Exa Web Search Results Count
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={settings.webSearchCount}
            onChange={(e) =>
              updateSettings({
                webSearchCount: Math.min(10, Math.max(1, parseInt(e.target.value || '5', 10))),
              })
            }
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs outline-none focus:border-cyan-500"
          />
        </div>

        <label className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 cursor-pointer">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">Stream Responses</span>
          <input
            type="checkbox"
            checked={settings.streamResponses}
            onChange={(e) => updateSettings({ streamResponses: e.target.checked })}
            className="h-4 w-4 accent-rose-500"
          />
        </label>
      </div>
    </aside>
  );
};
