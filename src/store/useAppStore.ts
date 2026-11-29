import { create } from 'zustand';
import {
  abortChatStream,
  fetchHealth,
  fetchModels,
  fetchTokenStats,
  runChatCompletion,
  searchWebExa,
} from '../services/hackclubApi';
import type {
  AppSettings,
  ChatAttachment,
  ChatMessage,
  ChatThread,
  HackClubModel,
  HealthStatus,
  PersistedStore,
  TokenStats,
  WebSearchSource,
} from '../types';

const LOCAL_STORAGE_KEY = 'hackclub-ai-studio-store-v1';

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  theme: 'dark',
  defaultModel: 'openai/gpt-4o-mini',
  favoriteModels: [
    'openai/gpt-4o-mini',
    'qwen/qwen3-32b',
    'deepseek/deepseek-r1-0528',
    'google/gemini-2.5-flash',
    'google/gemini-2.5-flash-image',
  ],
  systemPrompt: '',
  temperature: 0.7,
  topP: 1.0,
  maxTokens: 4096,
  reasoningEffort: 'default',
  pdfEngine: 'auto',
  aspectRatio: '1:1',
  streamResponses: true,
  webSearchCount: 5,
};

function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyChat(modelId: string, systemPrompt = ''): ChatThread {
  const now = Date.now();
  return {
    id: makeId('chat'),
    title: 'New Chat',
    modelId,
    pinned: false,
    systemPrompt,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function deriveChatTitle(text: string, attachments?: ChatAttachment[]): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean) {
    return clean.length > 44 ? clean.slice(0, 44) + '...' : clean;
  }
  if (attachments && attachments.length > 0) {
    return attachments[0].name;
  }
  return 'New Chat';
}

function applyThemeToDom(theme: 'dark' | 'light') {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  window.electronAPI?.setTheme(theme);
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(getState: () => AppState) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const state = getState();
    const payload: PersistedStore = {
      settings: state.settings,
      chats: state.chats,
      activeChatId: state.activeChatId,
      cachedModels: state.models,
      modelsFetchedAt: state.modelsFetchedAt ?? undefined,
    };
    try {
      if (window.electronAPI) {
        await window.electronAPI.saveStore(payload);
      } else {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // Ignore quota or transient disk errors
    }
  }, 250);
}

interface AppState {
  hydrated: boolean;
  settings: AppSettings;
  chats: ChatThread[];
  activeChatId: string | null;
  models: HackClubModel[];
  modelsLoading: boolean;
  modelsError: string | null;
  modelsFetchedAt: number | null;
  isGenerating: boolean;
  isSearchingWeb: boolean;
  activeRequestId: string | null;
  stats: TokenStats | null;
  health: HealthStatus | null;
  settingsOpen: boolean;
  ocrOpen: boolean;
  paramsDrawerOpen: boolean;
  sidebarOpen: boolean;

  init: () => Promise<void>;
  refreshModels: () => Promise<void>;
  refreshStatsAndHealth: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleFavoriteModel: (modelId: string) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setSettingsOpen: (open: boolean) => void;
  setOcrOpen: (open: boolean) => void;
  setParamsDrawerOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;

  newChat: (modelId?: string) => string;
  selectChat: (chatId: string) => void;
  deleteChat: (chatId: string) => void;
  renameChat: (chatId: string, title: string) => void;
  togglePinChat: (chatId: string) => void;
  setActiveChatModel: (modelId: string) => void;
  setActiveChatSystemPrompt: (prompt: string) => void;
  clearAllChats: () => void;

  sendMessage: (params: {
    text: string;
    attachments?: ChatAttachment[];
    webSearch?: boolean;
  }) => Promise<void>;
  stopGeneration: () => Promise<void>;
  regenerateMessage: (assistantMsgId: string, webSearch?: boolean) => Promise<void>;
  editAndResend: (userMsgId: string, newText: string, webSearch?: boolean) => Promise<void>;
  insertAssistantNote: (title: string, markdown: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  settings: DEFAULT_SETTINGS,
  chats: [],
  activeChatId: null,
  models: [],
  modelsLoading: false,
  modelsError: null,
  modelsFetchedAt: null,
  isGenerating: false,
  isSearchingWeb: false,
  activeRequestId: null,
  stats: null,
  health: null,
  settingsOpen: false,
  ocrOpen: false,
  paramsDrawerOpen: false,
  sidebarOpen: true,

  init: async () => {
    let loaded: PersistedStore | null = null;
    try {
      if (window.electronAPI) {
        loaded = await window.electronAPI.loadStore();
      } else {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) loaded = JSON.parse(raw) as PersistedStore;
      }
    } catch {
      loaded = null;
    }

    const mergedSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(loaded?.settings || {}),
    };
    applyThemeToDom(mergedSettings.theme);

    let chats = loaded?.chats || [];
    let activeChatId = loaded?.activeChatId || null;
    if (chats.length === 0) {
      const initial = createEmptyChat(mergedSettings.defaultModel, mergedSettings.systemPrompt);
      chats = [initial];
      activeChatId = initial.id;
    } else if (!activeChatId || !chats.some((c) => c.id === activeChatId)) {
      activeChatId = chats[0].id;
    }

    set({
      hydrated: true,
      settings: mergedSettings,
      chats,
      activeChatId,
      models: loaded?.cachedModels || [],
      modelsFetchedAt: loaded?.modelsFetchedAt ?? null,
      settingsOpen: !mergedSettings.apiKey,
    });

    // Fetch live models and health in background
    get().refreshModels();
    get().refreshStatsAndHealth();
  },

  refreshModels: async () => {
    set({ modelsLoading: true, modelsError: null });
    try {
      const list = await fetchModels();
      set({
        models: list,
        modelsLoading: false,
        modelsFetchedAt: Date.now(),
      });
      schedulePersist(get);
    } catch (err) {
      set({
        modelsLoading: false,
        modelsError: err instanceof Error ? err.message : 'Failed to load models',
      });
    }
  },

  refreshStatsAndHealth: async () => {
    const apiKey = get().settings.apiKey.trim();
    try {
      const health = await fetchHealth();
      set({ health });
    } catch {
      // Ignore health check errors silently
    }
    if (apiKey) {
      try {
        const stats = await fetchTokenStats(apiKey);
        set({ stats });
      } catch {
        // Invalid key or transient error
      }
    } else {
      set({ stats: null });
    }
  },

  updateSettings: (patch) => {
    set((state) => {
      const next = { ...state.settings, ...patch };
      if (patch.theme) {
        applyThemeToDom(patch.theme);
      }
      return { settings: next };
    });
    schedulePersist(get);
    if (patch.apiKey !== undefined) {
      get().refreshStatsAndHealth();
    }
  },

  toggleFavoriteModel: (modelId) => {
    set((state) => {
      const exists = state.settings.favoriteModels.includes(modelId);
      const favoriteModels = exists
        ? state.settings.favoriteModels.filter((id) => id !== modelId)
        : [modelId, ...state.settings.favoriteModels];
      return {
        settings: { ...state.settings, favoriteModels },
      };
    });
    schedulePersist(get);
  },

  setTheme: (theme) => {
    get().updateSettings({ theme });
  },

  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setOcrOpen: (open) => set({ ocrOpen: open }),
  setParamsDrawerOpen: (open) => set({ paramsDrawerOpen: open }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  newChat: (modelId) => {
    const { settings, chats, activeChatId } = get();
    const current = chats.find((c) => c.id === activeChatId);
    if (current && current.messages.length === 0 && !modelId) {
      return current.id;
    }
    const created = createEmptyChat(
      modelId || current?.modelId || settings.defaultModel,
      settings.systemPrompt
    );
    set({
      chats: [created, ...chats],
      activeChatId: created.id,
    });
    schedulePersist(get);
    return created.id;
  },

  selectChat: (chatId) => {
    set({ activeChatId: chatId });
    schedulePersist(get);
  },

  deleteChat: (chatId) => {
    const { chats, activeChatId, settings } = get();
    let remaining = chats.filter((c) => c.id !== chatId);
    let nextActive = activeChatId;
    if (remaining.length === 0) {
      const fresh = createEmptyChat(settings.defaultModel, settings.systemPrompt);
      remaining = [fresh];
      nextActive = fresh.id;
    } else if (activeChatId === chatId) {
      nextActive = remaining[0].id;
    }
    set({ chats: remaining, activeChatId: nextActive });
    schedulePersist(get);
  },

  renameChat: (chatId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    set((state) => ({
      chats: state.chats.map((c) => (c.id === chatId ? { ...c, title: trimmed } : c)),
    }));
    schedulePersist(get);
  },

  togglePinChat: (chatId) => {
    set((state) => ({
      chats: state.chats.map((c) => (c.id === chatId ? { ...c, pinned: !c.pinned } : c)),
    }));
    schedulePersist(get);
  },

  setActiveChatModel: (modelId) => {
    const { activeChatId } = get();
    set((state) => ({
      settings: { ...state.settings, defaultModel: modelId },
      chats: state.chats.map((c) =>
        c.id === activeChatId ? { ...c, modelId, updatedAt: Date.now() } : c
      ),
    }));
    schedulePersist(get);
  },

  setActiveChatSystemPrompt: (prompt) => {
    const { activeChatId } = get();
    set((state) => ({
      chats: state.chats.map((c) =>
        c.id === activeChatId ? { ...c, systemPrompt: prompt, updatedAt: Date.now() } : c
      ),
    }));
    schedulePersist(get);
  },

  clearAllChats: () => {
    const { settings } = get();
    const fresh = createEmptyChat(settings.defaultModel, settings.systemPrompt);
    set({ chats: [fresh], activeChatId: fresh.id });
    schedulePersist(get);
  },

  stopGeneration: async () => {
    const reqId = get().activeRequestId;
    if (reqId) {
      await abortChatStream(reqId);
    }
    set({ isGenerating: false, isSearchingWeb: false, activeRequestId: null });
  },

  sendMessage: async ({ text, attachments = [], webSearch = false }) => {
    const state = get();
    const apiKey = state.settings.apiKey.trim();
    if (!apiKey) {
      set({ settingsOpen: true });
      return;
    }
    if (state.isGenerating) return;
    if (!text.trim() && attachments.length === 0) return;

    let chat = state.chats.find((c) => c.id === state.activeChatId);
    if (!chat) {
      const id = get().newChat();
      chat = get().chats.find((c) => c.id === id)!;
    }

    const userMsg: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      content: text,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: Date.now(),
    };

    const assistantMsgId = makeId('msg');
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      reasoning: '',
      modelId: chat.modelId,
      createdAt: Date.now(),
    };

    const isFirstMessage = chat.messages.length === 0;
    const updatedTitle = isFirstMessage ? deriveChatTitle(text, attachments) : chat.title;
    const nextMessages = [...chat.messages, userMsg, assistantMsg];
    const targetChatId = chat.id;

    set((s) => ({
      chats: s.chats.map((c) =>
        c.id === targetChatId
          ? {
              ...c,
              title: updatedTitle,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c
      ),
      isGenerating: true,
      isSearchingWeb: webSearch,
    }));

    let webSources: WebSearchSource[] | undefined;
    let webContext: string | undefined;

    if (webSearch && text.trim()) {
      try {
        webSources = await searchWebExa(apiKey, text.trim(), state.settings.webSearchCount);
        if (webSources.length > 0) {
          webContext = webSources
            .map(
              (src, idx) =>
                `[${idx + 1}] ${src.title}\nURL: ${src.url}\n${src.snippet || ''}`
            )
            .join('\n\n');

          set((s) => ({
            chats: s.chats.map((c) =>
              c.id === targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, webSources } : m
                    ),
                  }
                : c
            ),
          }));
        }
      } catch (err) {
        const warn = err instanceof Error ? err.message : 'Web search failed';
        webContext = `Note: Web search failed (${warn}). Answer from your own knowledge and mention that live search was unavailable.`;
      } finally {
        set({ isSearchingWeb: false });
      }
    } else {
      set({ isSearchingWeb: false });
    }

    const requestId = makeId('req');
    set({ activeRequestId: requestId });

    const modelObj = get().models.find((m) => m.id === chat!.modelId);
    const historyForApi = nextMessages.filter((m) => m.id !== assistantMsgId);

    await runChatCompletion({
      requestId,
      apiKey,
      model: modelObj,
      modelId: chat.modelId,
      messages: historyForApi,
      systemPrompt: chat.systemPrompt ?? state.settings.systemPrompt,
      settings: state.settings,
      webContext,
      handlers: {
        onDelta: (patch) => {
          set((s) => ({
            chats: s.chats.map((c) =>
              c.id === targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) => {
                      if (m.id !== assistantMsgId) return m;
                      const mergedImages = patch.images
                        ? [...(m.generatedImages || []), ...patch.images]
                        : m.generatedImages;
                      return {
                        ...m,
                        content: m.content + (patch.contentDelta || ''),
                        reasoning: (m.reasoning || '') + (patch.reasoningDelta || ''),
                        generatedImages: mergedImages,
                        annotations: patch.annotations || m.annotations,
                        usage: patch.usage || m.usage,
                      };
                    }),
                    updatedAt: Date.now(),
                  }
                : c
            ),
          }));
        },
        onDone: () => {
          set({ isGenerating: false, isSearchingWeb: false, activeRequestId: null });
          schedulePersist(get);
          get().refreshStatsAndHealth();
        },
        onError: (errMsg) => {
          set((s) => ({
            isGenerating: false,
            isSearchingWeb: false,
            activeRequestId: null,
            chats: s.chats.map((c) =>
              c.id === targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, error: errMsg } : m
                    ),
                  }
                : c
            ),
          }));
          schedulePersist(get);
        },
      },
    });
  },

  regenerateMessage: async (assistantMsgId, webSearch = false) => {
    const state = get();
    if (state.isGenerating) return;
    const chat = state.chats.find((c) => c.id === state.activeChatId);
    if (!chat) return;
    const idx = chat.messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    const precedingUser = chat.messages
      .slice(0, idx)
      .reverse()
      .find((m) => m.role === 'user');
    if (!precedingUser) return;

    const userIdx = chat.messages.findIndex((m) => m.id === precedingUser.id);
    const trimmed = chat.messages.slice(0, userIdx);

    set((s) => ({
      chats: s.chats.map((c) => (c.id === chat.id ? { ...c, messages: trimmed } : c)),
    }));

    await get().sendMessage({
      text: precedingUser.content,
      attachments: precedingUser.attachments,
      webSearch,
    });
  },

  editAndResend: async (userMsgId, newText, webSearch = false) => {
    const state = get();
    if (state.isGenerating) return;
    const chat = state.chats.find((c) => c.id === state.activeChatId);
    if (!chat) return;
    const idx = chat.messages.findIndex((m) => m.id === userMsgId);
    if (idx < 0) return;

    const target = chat.messages[idx];
    const trimmed = chat.messages.slice(0, idx);
    set((s) => ({
      chats: s.chats.map((c) => (c.id === chat.id ? { ...c, messages: trimmed } : c)),
    }));

    await get().sendMessage({
      text: newText,
      attachments: target.attachments,
      webSearch,
    });
  },

  insertAssistantNote: (title, markdown) => {
    const state = get();
    let chat = state.chats.find((c) => c.id === state.activeChatId);
    if (!chat) {
      const id = get().newChat();
      chat = get().chats.find((c) => c.id === id)!;
    }
    const targetId = chat.id;
    const noteMsg: ChatMessage = {
      id: makeId('msg'),
      role: 'assistant',
      content: `### ${title}\n\n${markdown}`,
      modelId: 'mistral-ocr-latest',
      createdAt: Date.now(),
    };
    set((s) => ({
      chats: s.chats.map((c) =>
        c.id === targetId
          ? {
              ...c,
              title: c.messages.length === 0 ? title : c.title,
              messages: [...c.messages, noteMsg],
              updatedAt: Date.now(),
            }
          : c
      ),
    }));
    schedulePersist(get);
  },
}));
