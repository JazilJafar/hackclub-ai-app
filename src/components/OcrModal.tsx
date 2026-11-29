import React, { useRef, useState } from 'react';
import { Check, Copy, FileText, MessageSquarePlus, RefreshCw, ScanText, Upload, X } from 'lucide-react';
import { runOcr } from '../services/hackclubApi';
import { useAppStore } from '../store/useAppStore';
import { MarkdownRenderer } from './MarkdownRenderer';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export const OcrModal: React.FC = () => {
  const { ocrOpen, setOcrOpen, settings, setSettingsOpen, insertAssistantNote } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [markdown, setMarkdown] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!ocrOpen) return null;

  const handleFile = async (file: File) => {
    if (!settings.apiKey.trim()) {
      setOcrOpen(false);
      setSettingsOpen(true);
      return;
    }
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isImage && !isPdf) {
      setError('Please select an image (PNG/JPEG/WebP) or PDF document.');
      return;
    }

    setError(null);
    setMarkdown('');
    setFileName(file.name);
    setLoading(true);

    try {
      const dataUrl = await fileToDataUrl(file);
      const result = await runOcr(settings.apiKey.trim(), dataUrl, isImage ? 'image' : 'pdf');
      setMarkdown(result.markdown);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR processing failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!markdown) return;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSendToChat = () => {
    if (!markdown) return;
    insertAssistantNote(`OCR Extracted: ${fileName || 'Document'}`, markdown);
    setOcrOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ScanText className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="font-display text-lg">Mistral OCR Studio</h2>
              <p className="text-xs text-zinc-500">
                Extract structured Markdown, tables & LaTeX via <span className="font-mono">/proxy/v1/ocr</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOcrOpen(false)}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 border-slate-700 bg-zinc-50 dark:bg-zinc-950/60 p-6 text-center hover:border-cyan-500 transition"
          >
            {loading ? (
              <>
                <RefreshCw className="h-7 w-7 animate-spin text-cyan-400 mb-2" />
                <div className="text-sm font-medium">Running Mistral OCR on {fileName}...</div>
              </>
            ) : (
              <>
                <Upload className="h-7 w-7 text-zinc-400 mb-2" />
                <div className="text-sm font-medium">
                  Click or drop an Image / PDF here (up to ~15 MB)
                </div>
                {fileName && (
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-cyan-400">
                    <FileText className="h-3.5 w-3.5" />
                    Last file: {fileName}
                  </div>
                )}
              </>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-400">
              {error}
            </div>
          )}

          {markdown && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  Extracted Markdown
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy Markdown'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToChat}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-1 text-xs font-medium text-white !text-slate-900  hover:bg-cyan-400"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Insert into Chat
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 max-h-[340px] overflow-y-auto">
                <MarkdownRenderer content={markdown} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
