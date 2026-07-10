const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petApi', {
  ready: () => ipcRenderer.invoke('renderer-ready'),
  setSkin: (skin) => ipcRenderer.invoke('set-skin', skin),
  setFocusState: (state) => ipcRenderer.invoke('set-focus-state', state),
  setAssistantExpanded: (expanded) => ipcRenderer.invoke('set-assistant-expanded', expanded),
  appendMemo: (payload) => ipcRenderer.invoke('append-memo', payload),
  getMemoPath: () => ipcRenderer.invoke('get-memo-path'),
  readMemo: () => ipcRenderer.invoke('read-memo'),
  saveMemo: (text) => ipcRenderer.invoke('save-memo', { text }),
  getConfig: () => ipcRenderer.invoke('get-app-config'),
  saveConfig: (payload) => ipcRenderer.invoke('save-app-config', payload),
  setClipboardCapture: (enabled) => ipcRenderer.invoke('set-clipboard-capture', enabled),
  chat: (payload) => ipcRenderer.invoke('assistant-chat', payload),
  codex: (payload) => ipcRenderer.invoke('assistant-codex', payload),
  stopCodex: () => ipcRenderer.invoke('assistant-codex-stop'),
  resetCodexSession: () => ipcRenderer.invoke('assistant-codex-reset'),
  setAssistantMode: (mode) => ipcRenderer.invoke('assistant-mode-set', mode),
  selectCodexDirectory: () => ipcRenderer.invoke('select-codex-directory'),
  getTime: () => ipcRenderer.invoke('assistant-time'),
  getWeather: (location) => ipcRenderer.invoke('assistant-weather', { location }),
  move: (direction) => ipcRenderer.invoke('move-pet', direction),
  nudge: (dx, dy) => ipcRenderer.invoke('nudge-pet', { dx, dy }),
  onAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('pet-action', listener);
    return () => ipcRenderer.removeListener('pet-action', listener);
  },
  onCodexEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('assistant-codex-event', listener);
    return () => ipcRenderer.removeListener('assistant-codex-event', listener);
  }
});
