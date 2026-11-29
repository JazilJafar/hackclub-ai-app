export interface HackClubModel {
  id: string;
  canonical_slug?: string;
  name: string;
  created?: number;
  description?: string;
  context_length?: number;
  architecture?: {
    modality?: string;
    input_modalities?: string[];
    output_modalities?: string[];
  };
  pricing?: {
    prompt?: string;
    completion?: string;
  };
  top_provider?: {
    context_length?: number;
    max_completion_tokens?: number;
  };
  supported_parameters?: string[];
  reasoning?: {
    mandatory?: boolean;
    default_enabled?: boolean;
    supported_efforts?: string[];
    default_effort?: string;
  };
}

export interface ChatAttachment {
  id: string;
  kind: 'image' | 'pdf';
  name: string;
  mimeType: string;
  dataUrl: string;
  size: number;
}

export interface WebSearchSource {
  title: string;
  url: string;
  snippet?: string;
  publishedDate?: string;
}

export interface GeneratedImage {
  url: string;
}

export interface TokenUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning?: string;
  attachments?: ChatAttachment[];
  generatedImages?: GeneratedImage[];
  annotations?: unknown[];
  webSources?: WebSearchSource[];
  modelId?: string;
  usage?: TokenUsage;
  createdAt: number;
  error?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  modelId: string;
  pinned?: boolean;
  systemPrompt?: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export type PdfEngine = 'auto' | 'native' | 'mistral-ocr' | 'pdf-text';
export type ReasoningEffort = 'default' | 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';
export type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9';

export interface AppSettings {
  apiKey: string;
  theme: 'dark' | 'light';
  defaultModel: string;
  favoriteModels: string[];
  systemPrompt: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  reasoningEffort: ReasoningEffort;
  pdfEngine: PdfEngine;
  aspectRatio: AspectRatio;
  streamResponses: boolean;
  webSearchCount: number;
}

export interface TokenStats {
  totalRequests: number;
  totalTokens: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
}

export interface HealthStatus {
  status: string;
  openRouter?: boolean;
  mistral?: boolean;
  exa?: boolean;
  balanceRemaining?: number;
  dailyKeyUsageRemaining?: number;
  timestamp?: number;
}

export interface PersistedStore {
  settings: AppSettings;
  chats: ChatThread[];
  activeChatId: string | null;
  cachedModels?: HackClubModel[];
  modelsFetchedAt?: number;
}

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      loadStore: () => Promise<PersistedStore | null>;
      saveStore: (data: PersistedStore) => Promise<boolean>;
      apiRequest: (req: {
        url: string;
        method?: string;
        headers?: Record<string, string>;
        body?: string;
      }) => Promise<{
        ok: boolean;
        status: number;
        statusText: string;
        text: string;
        json: unknown;
      }>;
      streamChat: (req: {
        requestId: string;
        url: string;
        headers?: Record<string, string>;
        body: string;
      }) => Promise<void>;
      abortStream: (requestId: string) => Promise<boolean>;
      onStreamEvent: (
        callback: (payload: {
          requestId: string;
          type: 'chunk' | 'done' | 'end' | 'error' | 'aborted';
          data?: string;
          error?: string;
          status?: number;
        }) => void
      ) => () => void;
      saveImage: (payload: { dataUrl: string; defaultName?: string }) => Promise<boolean>;
      openExternal: (url: string) => Promise<void>;
      setTheme: (theme: 'dark' | 'light') => Promise<boolean>;
    };
  }
}
