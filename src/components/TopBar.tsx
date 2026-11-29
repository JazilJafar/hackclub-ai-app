import React from 'react';
import {
  AlertTriangle,
  Download,
  Moon,
  PanelLeft,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ModelSelector } from './ModelSelector';

export const TopBar: React.FC = () => {
  const {
    chats,
    activeChatId,
    setActiveChatModel,
    settings,
    setTheme,
    sidebarOpen,
    setSidebarOpen,
    paramsDrawerOpen,
    setParamsDrawerOpen,
    health,
    setSettingsOpen,
  } = useAppStore();

  const activeChat = chats.find((c) => c.id === activeChatId);
  const currentModelId = activeChat?.modelId || settings.defaultModel;

  const handleExportMarkdown = () => {
    if (!activeChat || activeChat.messages.length === 0) return;
    const md = activeChat.messages
      .map((m) => `### ${m.role === 'user' ? 'User' : m.modelId || 'Assistant'}\n\n${m.content}`)
      .join('\n\n---\n\n');
    const blob = new Blob([`# ${activeChat.title}\n\n${md}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChat.title.replace(/[^a-z0-9-_]+/gi, '_') || 'chat'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b px-3.5 backdrop-blur" style={{borderColor:'var(--app-border)',background:'var(--app-topbar)'}}>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition"
          style={{color:'var(--app-muted)'}}
          onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-10)';(e.currentTarget as HTMLElement).style.color='var(--app-accent)';}}
          onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <ModelSelector
          selectedModelId={currentModelId}
          onSelect={(id) => setActiveChatModel(id)}
        />
      </div>

      <div className="flex items-center gap-1.5">
        {health?.balanceRemaining !== undefined && health.balanceRemaining <= 0 && (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Hack Club AI's shared OpenRouter balance is currently $0.00 (checked via ai.hackclub.com/up)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-400 hover:bg-amber-500/20 transition"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="hidden md:inline">HCAI Pool Empty</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleExportMarkdown}
          disabled={!activeChat || activeChat.messages.length === 0}
          title="Export chat as Markdown"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition disabled:opacity-40"
          style={{color:'var(--app-muted)'}}
          onMouseEnter={e=>{if(!(e.currentTarget as HTMLButtonElement).disabled){(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-10)';(e.currentTarget as HTMLElement).style.color='var(--app-accent)';}}}
          onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}
        >
          <Download className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
          title="Toggle Dark / Light Mode"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition"
          style={{color:'var(--app-muted)'}}
          onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-10)';(e.currentTarget as HTMLElement).style.color='var(--app-accent)';}}
          onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setParamsDrawerOpen(!paramsDrawerOpen)}
          title="System Prompt & Parameters"
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
            paramsDrawerOpen
              ? ''
              : ''
          }`}
          style={paramsDrawerOpen
            ? {background:'var(--app-accent-soft-12)',color:'var(--app-accent)'}
            : {color:'var(--app-muted)'}
          }
          onMouseEnter={e=>{if(!paramsDrawerOpen){(e.currentTarget as HTMLElement).style.background='var(--app-accent-soft-07)';(e.currentTarget as HTMLElement).style.color='var(--app-text)';}}}
          onMouseLeave={e=>{if(!paramsDrawerOpen){(e.currentTarget as HTMLElement).style.background='transparent';(e.currentTarget as HTMLElement).style.color='var(--app-muted)';}}}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Parameters</span>
        </button>
      </div>
    </header>
  );
};
