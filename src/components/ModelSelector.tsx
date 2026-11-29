import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  ChevronDown,
  Eye,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  isFileCapableModel,
  isImageGenModel,
  isReasoningModel,
  isVisionModel,
} from '../services/hackclubApi';
import { useAppStore } from '../store/useAppStore';
import type { HackClubModel } from '../types';

type FilterTab = 'all' | 'favorites' | 'vision' | 'image-gen' | 'pdf' | 'reasoning';

function formatContext(ctx?: number): string {
  if (!ctx) return '';
  if (ctx >= 1_000_000) return `${(ctx / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (ctx >= 1000) return `${Math.round(ctx / 1000)}K`;
  return String(ctx);
}

interface ModelSelectorProps {
  selectedModelId: string;
  onSelect: (modelId: string) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({ selectedModelId, onSelect }) => {
  const {
    models,
    modelsLoading,
    modelsError,
    refreshModels,
    settings,
    toggleFavoriteModel,
  } = useAppStore();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId),
    [models, selectedModelId]
  );

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchInputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const favSet = useMemo(() => new Set(settings.favoriteModels), [settings.favoriteModels]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = models.filter((m) => {
      if (tab === 'favorites' && !favSet.has(m.id)) return false;
      if (tab === 'vision' && !isVisionModel(m)) return false;
      if (tab === 'image-gen' && !isImageGenModel(m)) return false;
      if (tab === 'pdf' && !isFileCapableModel(m)) return false;
      if (tab === 'reasoning' && !isReasoningModel(m)) return false;

      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      const aFav = favSet.has(a.id) ? 0 : 1;
      const bFav = favSet.has(b.id) ? 0 : 1;
      if (aFav !== bFav) return aFav - bFav;
      return a.name.localeCompare(b.name);
    });
  }, [models, query, tab, favSet]);

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: 'all', label: `All (${models.length})` },
    { id: 'favorites', label: 'Favorites' },
    { id: 'vision', label: 'Vision' },
    { id: 'image-gen', label: 'Image Gen' },
    { id: 'pdf', label: 'PDF' },
    { id: 'reasoning', label: 'Reasoning' },
  ];

  const renderBadges = (m: HackClubModel) => (
    <div className="flex flex-wrap items-center gap-1">
      {m.context_length && (
        <span className="rounded bg-zinc-200/80 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
          {formatContext(m.context_length)}
        </span>
      )}
      {isVisionModel(m) && (
        <span
          title="Vision (Image Input)"
          className="inline-flex items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-600 dark:text-sky-400"
        >
          <Eye className="h-2.5 w-2.5" />
          Vision
        </span>
      )}
      {isImageGenModel(m) && (
        <span
          title="Image Generation"
          className="inline-flex items-center gap-0.5 rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-[10px] font-medium text-fuchsia-600 dark:text-fuchsia-400"
        >
          <ImageIcon className="h-2.5 w-2.5" />
          Img Gen
        </span>
      )}
      {isFileCapableModel(m) && (
        <span
          title="Native PDF/File Support"
          className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400"
        >
          <FileText className="h-2.5 w-2.5" />
          PDF
        </span>
      )}
      {isReasoningModel(m) && (
        <span
          title="Reasoning / Thinking"
          className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400"
        >
          <Brain className="h-2.5 w-2.5" />
          Think
        </span>
      )}
    </div>
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-sm font-medium shadow-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition max-w-[340px]"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-cyan-400" />
        <span className="truncate">{selectedModel?.name || selectedModelId}</span>
        {selectedModel && isImageGenModel(selectedModel) && (
          <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-500">
            IMG
          </span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[480px] max-w-[92vw] overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl">
          <div className="border-b border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 500+ Hack Club AI models (e.g. gpt-4o, qwen, gemini, r1)..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 py-1.5 pl-9 pr-8 text-sm outline-none focus:border-cyan-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => refreshModels()}
                disabled={modelsLoading}
                title="Refresh live models from ai.hackclub.com/proxy/v1/models"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${modelsLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    tab === t.id
                      ? 'bg-cyan-500 text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {modelsError && (
            <div className="bg-cyan-500/10 px-3 py-2 text-xs text-cyan-400 border-b border-cyan-500/20">
              Could not refresh live list: {modelsError}
            </div>
          )}

          <div className="max-h-[380px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {filteredModels.length === 0 ? (
              <div className="py-10 text-center text-sm text-zinc-500">
                {modelsLoading ? 'Fetching models from ai.hackclub.com...' : 'No matching models found.'}
              </div>
            ) : (
              filteredModels.map((m) => {
                const active = m.id === selectedModelId;
                const isFav = favSet.has(m.id);
                return (
                  <div
                    key={m.id}
                    onClick={() => {
                      onSelect(m.id);
                      setOpen(false);
                    }}
                    className={`group flex cursor-pointer items-start justify-between gap-3 px-3.5 py-2.5 transition ${
                      active
                        ? 'bg-cyan-500/10 dark:bg-cyan-500/15'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {m.name}
                        </span>
                      </div>
                      <div className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {m.id}
                      </div>
                      {renderBadges(m)}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavoriteModel(m.id);
                      }}
                      title={isFav ? 'Remove from favorites' : 'Pin to favorites'}
                      className={`mt-0.5 rounded-lg p-1.5 transition ${
                        isFav
                          ? 'text-amber-400 hover:bg-amber-400/10'
                          : 'text-zinc-400 opacity-0 group-hover:opacity-100 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
