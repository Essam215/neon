// preload.js
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('neon:minimize'),
  close: () => ipcRenderer.send('neon:close'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('neon:toggle-always-on-top'),

  // Configuration API
  getConfig: () => ipcRenderer.invoke('neon:get-config'),
  saveConfig: (newConfig) => ipcRenderer.invoke('neon:save-config', newConfig),

  // Send a command to the main process and await a response
  sendCommand: (payload) => ipcRenderer.invoke('neon:command', payload),

  // Transcribe audio using Whisper
  transcribeAudio: (arrayBuffer) => ipcRenderer.invoke('neon:transcribe', arrayBuffer),

  // Listen for responses pushed from main → renderer
  onAssistantReply: (callback) => {
    const subscription = (_event, data) => callback(data)
    ipcRenderer.on('neon:reply', subscription)
    return () => ipcRenderer.removeListener('neon:reply', subscription)
  }
})