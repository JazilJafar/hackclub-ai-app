import { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

let mainWindow: BrowserWindow | null = null;
const activeStreams = new Map<string, AbortController>();

function getStorePath(): string {
  return path.join(app.getPath('userData'), 'hackclub-ai-studio.json');
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: '#09090b',
    title: 'Hack Club AI Studio',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'electron', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173/app.html';
  if (!app.isPackaged) {
    await mainWindow.loadURL(devUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'app.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark';
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  for (const controller of activeStreams.values()) {
    controller.abort();
  }
  activeStreams.clear();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('store:load', async () => {
  try {
    const raw = await fs.readFile(getStorePath(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
});

ipcMain.handle('store:save', async (_event, data: unknown) => {
  const filePath = getStorePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return true;
});

ipcMain.handle('app:set-theme', (_event, theme: 'dark' | 'light') => {
  nativeTheme.themeSource = theme;
  return true;
});

ipcMain.handle('shell:open-external', async (_event, url: string) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
  }
});

ipcMain.handle(
  'api:request',
  async (
    _event,
    req: { url: string; method?: string; headers?: Record<string, string>; body?: string }
  ) => {
    const response = await fetch(req.url, {
      method: req.method || 'GET',
      headers: req.headers,
      body: req.body,
    });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Non-JSON response preserved as text
    }
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      text,
      json,
    };
  }
);

ipcMain.handle('api:abort', (_event, requestId: string) => {
  const controller = activeStreams.get(requestId);
  if (controller) {
    controller.abort();
    activeStreams.delete(requestId);
    return true;
  }
  return false;
});

ipcMain.handle(
  'api:stream',
  async (
    event,
    req: { requestId: string; url: string; headers?: Record<string, string>; body: string }
  ) => {
    const controller = new AbortController();
    activeStreams.set(req.requestId, controller);
    const send = (payload: Record<string, unknown>) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('api:stream-event', { requestId: req.requestId, ...payload });
      }
    };

    try {
      const response = await fetch(req.url, {
        method: 'POST',
        headers: req.headers,
        body: req.body,
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errText = await response.text().catch(() => response.statusText);
        send({ type: 'error', status: response.status, error: errText || `HTTP ${response.status}` });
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
          if (!trimmed || trimmed.startsWith(':')) continue;
          if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') {
              send({ type: 'done' });
              continue;
            }
            send({ type: 'chunk', data: dataStr });
          }
        }
      }

      if (buffer.trim().startsWith('data:')) {
        const dataStr = buffer.trim().slice(5).trim();
        if (dataStr !== '[DONE]') {
          send({ type: 'chunk', data: dataStr });
        }
      }
      send({ type: 'end' });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      send({
        type: isAbort ? 'aborted' : 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeStreams.delete(req.requestId);
    }
  }
);

ipcMain.handle(
  'dialog:save-image',
  async (_event, payload: { dataUrl: string; defaultName?: string }) => {
    if (!mainWindow) return false;
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Generated Image',
      defaultPath: payload.defaultName || `hackclub-ai-${Date.now()}.png`,
      filters: [
        { name: 'PNG Image', extensions: ['png'] },
        { name: 'JPEG Image', extensions: ['jpg', 'jpeg'] },
        { name: 'WebP Image', extensions: ['webp'] },
      ],
    });
    if (canceled || !filePath) return false;

    const base64 = payload.dataUrl.includes(',')
      ? payload.dataUrl.split(',')[1]
      : payload.dataUrl;
    await fs.writeFile(filePath, Buffer.from(base64, 'base64'));
    return true;
  }
);
