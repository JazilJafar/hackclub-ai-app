import type {
  AppSettings,
  ChatMessage,
  GeneratedImage,
  HackClubModel,
  HealthStatus,
  TokenStats,
  TokenUsage,
  WebSearchSource,
} from '../types';

export const PROXY_BASE = 'https://ai.hackclub.com/proxy/v1';
export const HEALTH_URL = 'https://ai.hackclub.com/up';

interface RequestResult {
  ok: boolean;
  status: number;
  statusText: string;
  text: string;
  json: unknown;
}

async function requestJson(
  url: string,
  options: { method?: string; headers?: Record<string, string>; body?: string } = {}
): Promise<RequestResult> {
  if (window.electronAPI) {
    return window.electronAPI.apiRequest({
      url,
      method: options.method || 'GET',
      headers: options.headers,
      body: options.body,
    });
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: options.headers,
    body: options.body,
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    // preserve raw text
  }
  return {
    ok: res.ok,
    status: res.status,
    statusText: res.statusText,
    text,
    json,
  };
}

function extractErrorMessage(res: RequestResult): string {
  const j = res.json as Record<string, unknown> | null;
  if (j) {
    if (typeof j.error === 'string') return j.error;
    if (j.error && typeof (j.error as Record<string, unknown>).message === 'string') {
      return (j.error as Record<string, unknown>).message as string;
    }
    if (typeof j.message === 'string') return j.message;
  }
  return res.text || `HTTP ${res.status} ${res.statusText}`;
}

export async function fetchModels(): Promise<HackClubModel[]> {
  const res = await requestJson(`${PROXY_BASE}/models`);
  if (!res.ok) {
    throw new Error(extractErrorMessage(res));
  }
  const payload = res.json as { data?: HackClubModel[] } | null;
  const list = payload?.data ?? [];
  return list.filter((m) => m && typeof m.id === 'string');
}

export async function fetchTokenStats(apiKey: string): Promise<TokenStats> {
  const res = await requestJson(`${PROXY_BASE}/stats`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    throw new Error(extractErrorMessage(res));
  }
  return res.json as TokenStats;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await requestJson(HEALTH_URL);
  if (!res.ok && !res.json) {
    throw new Error(extractErrorMessage(res));
  }
  return (res.json as HealthStatus) || { status: 'down' };
}

export async function searchWebExa(
  apiKey: string,
  query: string,
  numResults = 5
): Promise<WebSearchSource[]> {
  const res = await requestJson(`${PROXY_BASE}/exa/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      numResults,
      contents: {
        text: { maxCharacters: 1600 },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Web search failed: ${extractErrorMessage(res)}`);
  }

  const data = res.json as {
    results?: Array<{
      title?: string;
      url?: string;
      text?: string;
      highlights?: string[];
      publishedDate?: string;
    }>;
  };

  return (data?.results || [])
    .filter((r) => r.url)
    .map((r) => ({
      title: r.title || r.url || 'Untitled source',
      url: r.url!,
      snippet: r.text || r.highlights?.join(' ... ') || '',
      publishedDate: r.publishedDate,
    }));
}

export interface OcrResult {
  model: string;
  markdown: string;
  pagesCount: number;
}

export async function runOcr(
  apiKey: string,
  dataUrl: string,
  kind: 'image' | 'pdf',
  tableFormat: 'markdown' | 'html' = 'markdown'
): Promise<OcrResult> {
  const document =
    kind === 'image'
      ? { type: 'image_url', image_url: dataUrl }
      : { type: 'document_url', document_url: dataUrl };

  const res = await requestJson(`${PROXY_BASE}/ocr`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'mistral-ocr-latest',
      document,
      table_format: tableFormat,
    }),
  });

  if (!res.ok) {
    throw new Error(`OCR failed: ${extractErrorMessage(res)}`);
  }

  const data = res.json as {
    model?: string;
    pages?: Array<{ index: number; markdown?: string }>;
  };

  const pages = data?.pages || [];
  const markdown = pages
    .map((p, idx) => (pages.length > 1 ? `## Page ${idx + 1}\n\n${p.markdown || ''}` : p.markdown || ''))
    .join('\n\n---\n\n');

  return {
    model: data?.model || 'mistral-ocr-latest',
    markdown: markdown.trim() || '_No text detected in document._',
    pagesCount: pages.length,
  };
}

export function isImageGenModel(model?: HackClubModel | null): boolean {
  if (!model) return false;
  return Boolean(model.architecture?.output_modalities?.includes('image'));
}

export function isVisionModel(model?: HackClubModel | null): boolean {
  if (!model) return false;
  return Boolean(model.architecture?.input_modalities?.includes('image'));
}

export function isFileCapableModel(model?: HackClubModel | null): boolean {
  if (!model) return false;
  return Boolean(model.architecture?.input_modalities?.includes('file'));
}

export function isReasoningModel(model?: HackClubModel | null): boolean {
  if (!model) return false;
  return Boolean(
    model.reasoning ||
      model.supported_parameters?.includes('reasoning') ||
      model.supported_parameters?.includes('include_reasoning')
  );
}

function buildApiMessages(
  messages: ChatMessage[],
  systemPrompt: string,
  webContextForLastUser?: string
): Array<Record<string, unknown>> {
  const apiMessages: Array<Record<string, unknown>> = [];

  const trimmedSystem = systemPrompt.trim();
  const fullSystem = webContextForLastUser
    ? `${trimmedSystem ? trimmedSystem + '\n\n' : ''}Use the following live web search results to answer accurately and cite sources with markdown links when helpful:\n\n${webContextForLastUser}`
    : trimmedSystem;

  if (fullSystem) {
    apiMessages.push({ role: 'system', content: fullSystem });
  }

  for (const msg of messages) {
    if (msg.role === 'system') continue;
    if (msg.role === 'assistant') {
      const entry: Record<string, unknown> = {
        role: 'assistant',
        content: msg.content || '',
      };
      if (msg.annotations && msg.annotations.length > 0) {
        entry.annotations = msg.annotations;
      }
      apiMessages.push(entry);
      continue;
    }

    const attachments = msg.attachments || [];
    if (attachments.length === 0) {
      apiMessages.push({ role: 'user', content: msg.content });
      continue;
    }

    const parts: Array<Record<string, unknown>> = [];
    if (msg.content.trim()) {
      parts.push({ type: 'text', text: msg.content });
    }
    for (const att of attachments) {
      if (att.kind === 'image') {
        parts.push({
          type: 'image_url',
          image_url: { url: att.dataUrl },
        });
      } else if (att.kind === 'pdf') {
        parts.push({
          type: 'file',
          file: {
            filename: att.name,
            file_data: att.dataUrl,
          },
        });
      }
    }
    apiMessages.push({ role: 'user', content: parts });
  }

  return apiMessages;
}

export interface StreamHandlers {
  onDelta: (patch: {
    contentDelta?: string;
    reasoningDelta?: string;
    images?: GeneratedImage[];
    annotations?: unknown[];
    usage?: TokenUsage;
  }) => void;
  onDone: () => void;
  onError: (err: string) => void;
}

const browserAbortControllers = new Map<string, AbortController>();

export async function abortChatStream(requestId: string): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.abortStream(requestId);
    return;
  }
  const ctrl = browserAbortControllers.get(requestId);
  if (ctrl) {
    ctrl.abort();
    browserAbortControllers.delete(requestId);
  }
}

export async function runChatCompletion(params: {
  requestId: string;
  apiKey: string;
  model: HackClubModel | undefined;
  modelId: string;
  messages: ChatMessage[];
  systemPrompt: string;
  settings: AppSettings;
  webContext?: string;
  handlers: StreamHandlers;
}): Promise<void> {
  const {
    requestId,
    apiKey,
    model,
    modelId,
    messages,
    systemPrompt,
    settings,
    webContext,
    handlers,
  } = params;

  const hasPdf = messages.some((m) => m.attachments?.some((a) => a.kind === 'pdf'));
  const imageGen = isImageGenModel(model);
  const supported = new Set(model?.supported_parameters || []);

  const body: Record<string, unknown> = {
    model: modelId,
    messages: buildApiMessages(messages, systemPrompt, webContext),
    stream: settings.streamResponses,
  };

  if (supported.size === 0 || supported.has('temperature')) {
    body.temperature = settings.temperature;
  }
  if (supported.has('top_p')) {
    body.top_p = settings.topP;
  }
  if (settings.maxTokens > 0 && (supported.size === 0 || supported.has('max_tokens'))) {
    body.max_tokens = settings.maxTokens;
  }

  if (
    settings.reasoningEffort !== 'default' &&
    (supported.has('reasoning') || supported.has('reasoning_effort'))
  ) {
    body.reasoning = { effort: settings.reasoningEffort };
  }

  if (imageGen) {
    body.modalities = ['image', 'text'];
    body.image_config = { aspect_ratio: settings.aspectRatio };
  }

  if (hasPdf && settings.pdfEngine !== 'auto') {
    body.plugins = [
      {
        id: 'file-parser',
        pdf: { engine: settings.pdfEngine },
      },
    ];
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (!settings.streamResponses) {
    const res = await requestJson(`${PROXY_BASE}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      handlers.onError(extractErrorMessage(res));
      return;
    }
    const data = res.json as {
      choices?: Array<{
        message?: {
          content?: string;
          reasoning?: string;
          reasoning_content?: string;
          images?: Array<{ image_url?: { url?: string } }>;
          annotations?: unknown[];
        };
      }>;
      usage?: TokenUsage;
    };
    const msg = data?.choices?.[0]?.message;
    const images: GeneratedImage[] = (msg?.images || [])
      .map((img) => img.image_url?.url)
      .filter((u): u is string => Boolean(u))
      .map((url) => ({ url }));

    handlers.onDelta({
      contentDelta: msg?.content || '',
      reasoningDelta: msg?.reasoning || msg?.reasoning_content || '',
      images: images.length > 0 ? images : undefined,
      annotations: msg?.annotations,
      usage: data?.usage,
    });
    handlers.onDone();
    return;
  }

  const processChunkJson = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as {
        error?: { message?: string } | string;
        choices?: Array<{
          delta?: {
            content?: string;
            reasoning?: string;
            reasoning_content?: string;
            images?: Array<{ image_url?: { url?: string } }>;
            annotations?: unknown[];
          };
          message?: {
            images?: Array<{ image_url?: { url?: string } }>;
            annotations?: unknown[];
          };
        }>;
        usage?: TokenUsage;
      };

      if (parsed.error) {
        const msg =
          typeof parsed.error === 'string'
            ? parsed.error
            : parsed.error.message || 'Unknown stream error';
        handlers.onError(msg);
        return;
      }

      const choice = parsed.choices?.[0];
      const delta = choice?.delta;
      const imagesRaw = delta?.images || choice?.message?.images;
      const images = imagesRaw
        ?.map((i) => i.image_url?.url)
        .filter((u): u is string => Boolean(u))
        .map((url) => ({ url }));

      handlers.onDelta({
        contentDelta: delta?.content || '',
        reasoningDelta: delta?.reasoning || delta?.reasoning_content || '',
        images: images && images.length > 0 ? images : undefined,
        annotations: delta?.annotations || choice?.message?.annotations,
        usage: parsed.usage,
      });
    } catch {
      // Ignore partial or non-JSON keepalive payloads
    }
  };

  if (window.electronAPI) {
    let finished = false;
    const unsubscribe = window.electronAPI.onStreamEvent((ev) => {
      if (ev.requestId !== requestId) return;
      if (ev.type === 'chunk' && ev.data) {
        processChunkJson(ev.data);
      } else if (ev.type === 'done' || ev.type === 'end' || ev.type === 'aborted') {
        if (!finished) {
          finished = true;
          unsubscribe();
          handlers.onDone();
        }
      } else if (ev.type === 'error') {
        if (!finished) {
          finished = true;
          unsubscribe();
          handlers.onError(ev.error || 'Stream error');
        }
      }
    });

    await window.electronAPI.streamChat({
      requestId,
      url: `${PROXY_BASE}/chat/completions`,
      headers,
      body: JSON.stringify(body),
    });
    return;
  }

  // Browser fallback
  const controller = new AbortController();
  browserAbortControllers.set(requestId, controller);
  try {
    const response = await fetch(`${PROXY_BASE}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok || !response.body) {
      const txt = await response.text().catch(() => response.statusText);
      handlers.onError(txt || `HTTP ${response.status}`);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.slice(5).trim();
        if (dataStr === '[DONE]') continue;
        processChunkJson(dataStr);
      }
    }
    handlers.onDone();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      handlers.onDone();
    } else {
      handlers.onError(err instanceof Error ? err.message : String(err));
    }
  } finally {
    browserAbortControllers.delete(requestId);
  }
}
