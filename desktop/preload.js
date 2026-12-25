const { contextBridge, ipcRenderer } = require('electron');

// Narrow API for the browser chrome UI only (no raw ipc access for pages).
contextBridge.exposeInMainWorld('browserAPI', {
  onKey: (callback) => ipcRenderer.on('browser-key', (_event, payload) => callback(payload)),
});
