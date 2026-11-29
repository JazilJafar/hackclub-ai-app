import React, { useState } from 'react';
import {
  Bot,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Pencil,
  RotateCcw,
  User,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { ChatMessage } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreamingHere: boolean;
  webSearchEnabled: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isStreamingHere,
  webSearchEnabled,
}) => {
  const { regenerateMessage, editAndResend, isGenerating } = useAppStore();
  const [copied, setCopied] = useState(false);
  const [reasoningOpen, setReasoningOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);

  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleSaveImage = async (dataUrl: string, idx: number) => {
    const filename = `hackclub-ai-${Date.now()}-${idx + 1}.png`;
    if (window.electronAPI) {
      await window.electronAPI.saveImage({ dataUrl, defaultName: filename });
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const handleSaveEdit = async () => {
    if (!editText.trim()) return;
    setEditing(false);
    await editAndResend(message.id, editText, webSearchEnabled);
  };

  if (isUser) {
    return (
      <div className="group flex justify-end">
        <div className="max-w-[82%] space-y-2">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) =>
                att.kind === 'image' ? (
                  <img
                    key={att.id}
                    src={att.dataUrl}
                    alt={att.name}
                    className="max-h-48 rounded-xl border border-zinc-200 dark:border-zinc-800 object-cover shadow-sm"
                  />
                ) : (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 text-xs"
                  >
                    <FileText className="h-4 w-4 text-cyan-400" />
                    <span className="max-w-[200px] truncate">{att.name}</span>
                  </div>
                )
              )}
            </div>
          )}

          {editing ? (
            <div className="rounded-2xl border p-3 space-y-2 min-w-[320px]" style={{borderColor:'var(--app-accent-40)',background:'var(--app-surface)'}}>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={3}
                className="w-full resize-y rounded-xl p-2.5 text-sm outline-none"
                style={{border:'1px solid var(--app-border)',background:'var(--app-bg)',color:'var(--app-text)'}}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setEditText(message.content);
                  }}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={isGenerating}
                  className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-medium text-slate-900 hover:bg-cyan-400 disabled:opacity-50"
                >
                  Save & Resend
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 justify-end">
              <div
                className="rounded-2xl rounded-tr-md border px-4 py-2.5 text-sm whitespace-pre-wrap break-words"
                style={{background:'var(--app-user-bubble)',color:'var(--app-text)',borderColor:'var(--app-user-bubble-border)'}}
              >
                {message.content}
              </div>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{background:'var(--app-surface)',color:'var(--app-accent)'}}>
                <User className="h-4 w-4" />
              </div>
            </div>
          )}

          {!editing && !isGenerating && (
            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition pr-10">
              <button
                type="button"
                onClick={() => {
                  setEditText(message.content);
                  setEditing(true);
                }}
                title="Edit & resend"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy message"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border mt-0.5" style={{background:'var(--app-accent-soft-10)',color:'var(--app-accent)',borderColor:'var(--app-accent-soft-25)'}}>
        <Bot className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-center gap-2 text-xs" style={{color:'var(--app-muted)'}}>
          <span className="font-mono font-medium" style={{color:'var(--app-accent)'}}>
            {message.modelId || 'Assistant'}
          </span>
          {message.usage?.total_tokens && (
            <span className="rounded-md px-1.5 py-0.5 text-[10px]" style={{background:'var(--app-accent-soft-10)',color:'var(--app-accent-hover)'}}>
              {message.usage.total_tokens.toLocaleString()} tokens
            </span>
          )}
        </div>

        {message.webSources && message.webSources.length > 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setSourcesOpen((o) => !o)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            >
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-sky-500" />
                Web Search Sources ({message.webSources.length})
              </span>
              {sourcesOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
            {sourcesOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-zinc-200 dark:border-zinc-800 p-2.5">
                {message.webSources.map((src, i) => (
                  <a
                    key={src.url + i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (window.electronAPI) {
                        e.preventDefault();
                        window.electronAPI.openExternal(src.url);
                      }
                    }}
                    className="flex items-start justify-between gap-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 text-xs hover:border-sky-500/50 transition"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                        {src.title}
                      </div>
                      <div className="truncate text-[11px] text-zinc-500">{src.url}</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400 mt-0.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {message.reasoning && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setReasoningOpen((o) => !o)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            >
              <span className="inline-flex items-center gap-1.5">
                <Brain className="h-3.5 w-3.5" />
                Thinking Process
                {isStreamingHere && !message.content && (
                  <span className="ml-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                )}
              </span>
              {reasoningOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
            {reasoningOpen && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                {message.reasoning}
              </div>
            )}
          </div>
        )}

        {message.content ? (
          <MarkdownRenderer content={message.content} />
        ) : isStreamingHere && !message.error ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500 py-1">
            <span className="inline-flex gap-1">
              <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400" />
            </span>
            <span>Generating response...</span>
          </div>
        ) : null}

        {message.generatedImages && message.generatedImages.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {message.generatedImages.map((img, idx) => (
              <div
                key={idx}
                className="group/img relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950"
              >
                <img
                  src={img.url}
                  alt={`Generated ${idx + 1}`}
                  className="w-full h-auto object-contain max-h-[460px]"
                />
                <button
                  type="button"
                  onClick={() => handleSaveImage(img.url, idx)}
                  className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900/85 backdrop-blur px-3 py-1.5 text-xs font-medium text-white shadow-lg opacity-0 group-hover/img:opacity-100 hover:bg-cyan-400 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save Image
                </button>
              </div>
            ))}
          </div>
        )}

        {message.error && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-400 dark:text-rose-400 space-y-1">
            <div>
              <span className="font-semibold">Error:</span> {message.error}
            </div>
            {(message.error.includes('402') ||
              message.error.toLowerCase().includes('insufficient credits')) && (
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Tip: OpenRouter rejected this due to insufficient credits — either Hack Club AI&apos;s shared OpenRouter balance is temporarily empty (check Settings → Hack Club AI Health), or <span className="font-mono">Max Tokens</span> in Parameters is reserving more than your remaining balance.
              </div>
            )}
          </div>
        )}

        {!isStreamingHere && (
          <div className="flex items-center gap-1 pt-0.5 opacity-0 group-hover:opacity-100 transition">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => regenerateMessage(message.id, webSearchEnabled)}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" />
              Regenerate
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
