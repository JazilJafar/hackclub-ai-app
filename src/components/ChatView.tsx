import React, { useEffect, useRef, useState } from 'react';
import { Code2, Globe, Image as ImageIcon, KeyRound, ScanText, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Composer } from './Composer';
import { MessageBubble } from './MessageBubble';

export const ChatView: React.FC = () => {
  const {
    chats,
    activeChatId,
    models,
    settings,
    isGenerating,
    sendMessage,
    setActiveChatModel,
    setSettingsOpen,
    setOcrOpen,
  } = useAppStore();

  const [webSearch, setWebSearch] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find((c) => c.id === activeChatId);
  const activeModel = models.find((m) => m.id === (activeChat?.modelId || settings.defaultModel));
  const messages = activeChat?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: isGenerating ? 'auto' : 'smooth' });
  }, [messages.length, messages[messages.length - 1]?.content, isGenerating]);

  const starterPrompts = [
    {
      icon: Code2,
      title: 'Build a React or Python script',
      prompt: 'Write a clean Python script that watches a folder and organizes files by extension.',
      onClick: () => sendMessage({ text: 'Write a clean Python script that watches a folder and organizes files by extension.', webSearch }),
    },
    {
      icon: Globe,
      title: 'Search the live web with Exa',
      prompt: 'What are the latest Hack Club YSWS programs or events happening right now?',
      onClick: () => {
        setWebSearch(true);
        sendMessage({
          text: 'What are the latest Hack Club YSWS programs or events happening right now?',
          webSearch: true,
        });
      },
    },
    {
      icon: ImageIcon,
      title: 'Generate an image',
      prompt: 'A cozy cyberpunk hacker desk in Tokyo at night with warm neon glow, pixel art style',
      onClick: () => {
        setActiveChatModel('google/gemini-2.5-flash-image');
        sendMessage({
          text: 'A cozy cyberpunk hacker desk in Tokyo at night with warm neon glow, pixel art style',
          webSearch: false,
        });
      },
    },
    {
      icon: ScanText,
      title: 'Extract text from PDF or Image (OCR)',
      prompt: 'Open Mistral OCR Studio to parse scanned documents and tables into Markdown.',
      onClick: () => setOcrOpen(true),
    },
  ];

  return (
    <div className="flex flex-1 flex-col min-w-0 h-full" style={{background:'var(--app-bg)'}}>
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm" style={{background:'var(--app-accent-soft-10)',borderColor:'var(--app-accent-soft-25)',color:'var(--app-accent)'}}>
              <Sparkles className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl" style={{color:'var(--app-text)'}}>
              Hack Club AI Studio
            </h1>
            <p className="mt-2 max-w-md text-sm" style={{color:'var(--app-muted)'}}>
              Chat with 500+ models from <span className="font-mono" style={{color:'var(--app-accent-hover)'}}>ai.hackclub.com</span>, generate images, attach PDFs & images, search the web with Exa, and run Mistral OCR.
            </p>

            {!settings.apiKey.trim() && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm transition"
                style={{background:'var(--app-accent)',color:'var(--app-on-accent)'}}
                onMouseEnter={e=>(e.currentTarget.style.background='var(--app-accent-hover)')}
                onMouseLeave={e=>(e.currentTarget.style.background='var(--app-accent)')}
              >
                <KeyRound className="h-4 w-4" />
                Paste Your Hack Club AI API Key
              </button>
            )}

            <div className="mt-8 grid w-full grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {starterPrompts.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={item.onClick}
                    className="group rounded-2xl border p-4 hover:border-cyan-500/40 transition"
                    style={{borderColor:'var(--app-border)',background:'var(--app-surface-translucent)'}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--app-surface-strong)';}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='var(--app-surface-translucent)';}}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold" style={{color:'var(--app-text)'}}>
                      <Icon className="h-4 w-4" style={{color:'var(--app-accent)'}} />
                      {item.title}
                    </div>
                    <p className="mt-1.5 text-xs line-clamp-2" style={{color:'var(--app-muted)'}}>
                      {item.prompt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl space-y-6">
            {messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreamingHere={isGenerating && idx === messages.length - 1 && msg.role === 'assistant'}
                webSearchEnabled={webSearch}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <Composer
        activeModel={activeModel}
        webSearch={webSearch}
        onToggleWebSearch={() => setWebSearch((w) => !w)}
      />
    </div>
  );
};
