import React, { useMemo, useState } from 'react';
import {
  Check,
  KeyRound,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  ScanText,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const Sidebar: React.FC = () => {
  const {
    chats,
    activeChatId,
    selectChat,
    newChat,
    deleteChat,
    renameChat,
    togglePinChat,
    settings,
    stats,
    setSettingsOpen,
    setOcrOpen,
    sidebarOpen,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? chats.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.content.toLowerCase().includes(q))
        )
      : chats;

    return [...list].sort((a, b) => {
      const aPin = a.pinned ? 0 : 1;
      const bPin = b.pinned ? 0 : 1;
      if (aPin !== bPin) return aPin - bPin;
      return b.updatedAt - a.updatedAt;
    });
  }, [chats, query]);

  if (!sidebarOpen) return null;

  const hasKey = Boolean(settings.apiKey.trim());

  return (
    <aside className="flex h-full w-[272px] shrink-0 flex-col border-r" style={{borderColor:'var(--app-border)',background:'var(--app-bg)'}}>
      <div className="flex items-center justify-between px-4 py-3.5 border-b" style={{borderColor:'var(--app-border)'}}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-sm" style={{background:'var(--app-accent)'}}>
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="font-display text-[15px]" style={{color:'var(--app-text)'}}>
              Hack Club AI
            </div>
            <div className="text-[11px]" style={{color:'var(--app-muted)'}}>Desktop Studio</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => newChat()}
          title="New Chat"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-900 transition hover:text-slate-900"
          style={{background:'var(--app-accent-soft-15)',color:'var(--app-accent)'}}
          onMouseEnter={e=>{e.currentTarget.style.background='var(--app-accent)';e.currentTarget.style.color='var(--app-on-accent)';}}
          onMouseLeave={e=>{e.currentTarget.style.background='var(--app-accent-soft-15)';e.currentTarget.style.color='var(--app-accent)';}}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full rounded-xl py-1.5 pl-8 pr-7 text-xs outline-none"
            style={{border:'1px solid var(--app-border)',background:'var(--app-surface)',color:'var(--app-text)'}}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {filtered.map((chat) => {
          const active = chat.id === activeChatId;
          const isEditing = editingId === chat.id;
          return (
            <div
              key={chat.id}
              onClick={() => !isEditing && selectChat(chat.id)}
              className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs cursor-pointer transition ${
                active
                  ? 'font-medium'
                  : ''
              }`}
              style={active
                ? {background:'var(--app-accent-soft-12)',color:'var(--app-accent)'}
                : {color:'var(--app-muted)'}}
              onMouseEnter={e=>{ if(!active)(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-07)'; (e.currentTarget as HTMLElement).style.color='var(--app-text)';}}
              onMouseLeave={e=>{ if(!active){(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}}
            >
              {chat.pinned ? (
                <Pin className="h-3.5 w-3.5 shrink-0" style={{color:'var(--app-accent)'}} />
              ) : (
                <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
              )}

              {isEditing ? (
                <div className="flex flex-1 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        renameChat(chat.id, editTitle);
                        setEditingId(null);
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    autoFocus
                    className="w-full rounded bg-zinc-950 px-1.5 py-0.5 text-xs outline-none"
                    style={{border:'1px solid var(--app-accent)', background:'var(--app-surface)', color:'var(--app-text)'}}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      renameChat(chat.id, editTitle);
                      setEditingId(null);
                    }}
                    className="text-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="flex-1 truncate">{chat.title}</span>
                  <div className="hidden group-hover:flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinChat(chat.id);
                      }}
                      title={chat.pinned ? 'Unpin' : 'Pin'}
                      className="rounded p-1 hover:bg-zinc-300/60 dark:hover:bg-zinc-700"
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(chat.id);
                        setEditTitle(chat.title);
                      }}
                      title="Rename"
                      className="rounded p-1 hover:bg-zinc-300/60 dark:hover:bg-zinc-700"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteChat(chat.id);
                      }}
                      title="Delete"
                      className="rounded p-1 hover:bg-cyan-500/20 hover:text-cyan-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t p-3 space-y-2" style={{borderColor:'var(--app-border)'}}>
        {stats && (
          <div className="rounded-xl px-3 py-2 text-[11px] flex items-center justify-between" style={{background:'var(--app-surface)',color:'var(--app-muted)'}}>
            <span>Total Tokens</span>
            <span className="font-mono font-semibold" style={{color:'var(--app-accent)'}}>
              {stats.totalTokens.toLocaleString()}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
              hasKey
                ? ''
                : 'border border-amber-500/30'
            }`}
            style={hasKey
              ? {background:'var(--app-surface)',color:'var(--app-muted)'}
              : {background:'var(--app-warn-bg)',color:'var(--app-warn-text)'}
            }
          >
            {hasKey ? <Settings className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
            <span className="truncate">{hasKey ? 'API Key & Settings' : 'Add API Key'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOcrOpen(true)}
            title="Mistral OCR Tool"
            className="inline-flex items-center justify-center rounded-xl p-2 transition"
            style={{background:'var(--app-surface)',color:'var(--app-muted)'}}
          >
            <ScanText className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
