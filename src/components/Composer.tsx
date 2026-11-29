import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  FileText,
  Globe,
  Image as ImageIcon,
  Paperclip,
  ScanText,
  Square,
  X,
} from 'lucide-react';
import { isImageGenModel } from '../services/hackclubApi';
import { useAppStore } from '../store/useAppStore';
import type { AspectRatio, ChatAttachment, HackClubModel } from '../types';

const ASPECT_RATIOS: AspectRatio[] = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

interface ComposerProps {
  activeModel?: HackClubModel;
  webSearch: boolean;
  onToggleWebSearch: () => void;
}

export const Composer: React.FC<ComposerProps> = ({
  activeModel,
  webSearch,
  onToggleWebSearch,
}) => {
  const {
    sendMessage,
    stopGeneration,
    isGenerating,
    isSearchingWeb,
    settings,
    updateSettings,
    setOcrOpen,
  } = useAppStore();

  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const imageGenActive = isImageGenModel(activeModel);

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    const added: ChatAttachment[] = [];
    for (const f of list) {
      const isImage = f.type.startsWith('image/');
      const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
      if (!isImage && !isPdf) continue;

      const dataUrl = await readFileAsDataUrl(f);
      added.push({
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind: isImage ? 'image' : 'pdf',
        name: f.name,
        mimeType: f.type || (isPdf ? 'application/pdf' : 'image/png'),
        dataUrl,
        size: f.size,
      });
    }
    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added]);
    }
  };

  const handleSend = async () => {
    if (isGenerating) return;
    if (!text.trim() && attachments.length === 0) return;

    const payloadText = text;
    const payloadAtts = attachments;
    setText('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await sendMessage({
      text: payloadText,
      attachments: payloadAtts,
      webSearch,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      await addFiles(items);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-4 pt-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            await addFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border shadow-lg transition ${
          dragActive
            ? ''
            : ''
        }`}
        style={dragActive
          ? {borderColor:'var(--app-accent)',boxShadow:'0 0 0 2px var(--app-accent-soft-25)',background:'var(--app-surface)'}
          : {borderColor:'var(--app-border)',background:'var(--app-surface)'}
        }
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-zinc-100 dark:border-zinc-800 p-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/80 p-1.5 pr-7"
              >
                {att.kind === 'image' ? (
                  <img
                    src={att.dataUrl}
                    alt={att.name}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                    <FileText className="h-5 w-5" />
                  </div>
                )}
                <div className="max-w-[140px]">
                  <div className="truncate text-xs font-medium">{att.name}</div>
                  <div className="text-[10px] text-zinc-500">
                    {(att.size / 1024).toFixed(1)} KB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                  className="absolute right-1.5 top-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700 p-0.5 text-zinc-600 dark:text-zinc-200  hover:bg-cyan-400 hover:text-white transition"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 220) + 'px';
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          rows={1}
          placeholder={
            imageGenActive
              ? 'Describe the image you want to generate...'
              : 'Message Hack Club AI... (Drop images/PDFs or press Shift+Enter for new line)'
          }
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm placeholder:text-slate-500 outline-none max-h-[220px]"
          style={{color:'var(--app-text)'}}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach Image or PDF"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span>Attach</span>
            </button>

            <button
              type="button"
              onClick={onToggleWebSearch}
              title="Ground answers with live Exa web search (/proxy/v1/exa/search)"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                webSearch
                  ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                  : 'border border-transparent'
              }`}
              style={!webSearch ? {color:'var(--app-muted)'} : {}}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Web Search</span>
            </button>

            <button
              type="button"
              onClick={() => setOcrOpen(true)}
              title="Extract text & tables using Mistral OCR (/proxy/v1/ocr)"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <ScanText className="h-3.5 w-3.5" />
              <span>OCR</span>
            </button>

            {imageGenActive && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1 text-xs text-fuchsia-600 dark:text-fuchsia-300">
                <ImageIcon className="h-3.5 w-3.5" />
                <select
                  value={settings.aspectRatio}
                  onChange={(e) =>
                    updateSettings({ aspectRatio: e.target.value as AspectRatio })
                  }
                  className="bg-transparent outline-none cursor-pointer font-medium"
                >
                  {ASPECT_RATIOS.map((r) => (
                    <option key={r} value={r} className="bg-zinc-900 text-zinc-100">
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isSearchingWeb && (
              <span className="text-xs text-sky-500 animate-pulse">Searching web...</span>
            )}
            {isGenerating ? (
              <button
                type="button"
                onClick={() => stopGeneration()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90 transition"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!text.trim() && attachments.length === 0}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
              style={{background:'var(--app-accent)'}}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-1.5 text-center text-[11px]" style={{color:'var(--app-muted-dim)'}}>
        Powered by <span className="font-medium">ai.hackclub.com/proxy/v1</span> · API key & chats stored locally on your PC
      </div>
    </div>
  );
};
