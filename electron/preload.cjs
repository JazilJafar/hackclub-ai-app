const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (data) => ipcRenderer.invoke('store:save', data),
  apiRequest: (req) => ipcRenderer.invoke('api:request', req),
  streamChat: (req) => ipcRenderer.invoke('api:stream', req),
  abortStream: (requestId) => ipcRenderer.invoke('api:abort', requestId),
  onStreamEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('api:stream-event', listener);
    return () => ipcRenderer.removeListener('api:stream-event', listener);
  },
  saveImage: (payload) => ipcRenderer.invoke('dialog:save-image', payload),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
  setTheme: (theme) => ipcRenderer.invoke('app:set-theme', theme),
  isElectron: true,
});
