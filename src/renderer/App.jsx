// src/renderer/App.jsx
import React, { useState, useEffect } from 'react'
import Header from './components/Header'
import ChatInterface from './components/ChatInterface'
import Dashboard from './components/Dashboard'
import Settings from './components/Settings'

export default function App() {
  const [activeTab, setActiveTab] = useState('assistant') // 'assistant', 'dashboard', 'settings'
  const [assistantState, setAssistantState] = useState('idle') // 'idle', 'listening', 'thinking', 'speaking'
  const [messages, setMessages] = useState([])
  const [config, setConfig] = useState({
    openaiApiKey: '',
    apps: {},
    websites: {},
    voiceEnabled: true,
    voiceName: '',
    voiceRate: 1.0
  })

  // Load configuration from local store on startup
  useEffect(() => {
    async function loadConfig() {
      try {
        const loadedConfig = await window.electronAPI.getConfig()
        if (loadedConfig) {
          setConfig(loadedConfig)
        }
      } catch (err) {
        console.error('[App] Failed to load config:', err)
      }
    }
    loadConfig()
  }, [])

  // Sync state and persist config changes via IPC
  const handleSaveConfig = async (newConfigUpdate) => {
    try {
      const updated = await window.electronAPI.saveConfig(newConfigUpdate)
      if (updated) {
        setConfig(updated)
      }
    } catch (err) {
      console.error('[App] Failed to save config:', err)
    }
  }

  // Orchestrate command flow (Wall 1 Secure routing entry)
  const handleSendMessage = async (text) => {
    if (!text.trim()) return

    // 1. Add user message to log
    const userMessage = { role: 'user', content: text }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    
    setAssistantState('thinking')

    // 2. Format history for context (keep last 10 messages for memory)
    const historyContext = messages.slice(-10)

    try {
      // 3. Dispatch secure IPC query (Wall 1 boundary)
      const result = await window.electronAPI.sendCommand({
        query: text,
        history: historyContext
      })

      // 4. Update Assistant Reply
      if (result && result.status === 'ok') {
        const assistantMessage = { role: 'assistant', content: result.response }
        setMessages(prev => [...prev, assistantMessage])
      } else {
        const errorMessage = { 
          role: 'assistant', 
          content: result?.response || 'Failed to establish query link with NEON Core.' 
        }
        setMessages(prev => [...prev, errorMessage])
        setAssistantState('idle')
      }
    } catch (err) {
      console.error('[App] IPC transaction error:', err)
      const errorMessage = { 
        role: 'assistant', 
        content: `Core connection error: ${err.message}` 
      }
      setMessages(prev => [...prev, errorMessage])
      setAssistantState('idle')
    }
  }

  return (
    <div className="w-full h-full glass-panel rounded-2xl flex flex-col justify-between overflow-hidden shadow-2xl border border-neon-border/40 select-none">
      
      {/* 1. Frameless Custom Window Controls Titlebar */}
      <Header />

      {/* 2. Main Tab Viewport */}
      <main className="flex-1 w-full overflow-hidden relative">
        {activeTab === 'assistant' && (
          <ChatInterface 
            messages={messages} 
            onSendMessage={handleSendMessage} 
            assistantState={assistantState}
            setAssistantState={setAssistantState}
            config={config}
          />
        )}
        {activeTab === 'dashboard' && (
          <Dashboard 
            config={config} 
            onSendMessage={handleSendMessage}
            assistantState={assistantState}
          />
        )}
        {activeTab === 'settings' && (
          <Settings 
            config={config} 
            onSaveConfig={handleSaveConfig} 
          />
        )}
      </main>

      {/* 3. Bottom Glassmorphic Navigation Dock */}
      <nav className="w-full h-14 border-t border-neon-border/40 flex items-center justify-around bg-neon-dark/95 backdrop-blur-md rounded-b-2xl py-1 no-drag-region z-50">
        
        {/* Assistant Tab Button */}
        <button
          onClick={() => setActiveTab('assistant')}
          className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-all duration-300 ${
            activeTab === 'assistant' 
              ? 'text-neon-cyan text-glow-cyan' 
              : 'text-neon-dim hover:text-neon-text hover:bg-neon-muted/10'
          }`}
        >
          <svg className="w-4.5 h-4.5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span className="text-[8px] font-mono tracking-widest uppercase">Assistant</span>
        </button>

        {/* Dashboard Tab Button */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-all duration-300 ${
            activeTab === 'dashboard' 
              ? 'text-neon-cyan text-glow-cyan' 
              : 'text-neon-dim hover:text-neon-text hover:bg-neon-muted/10'
          }`}
        >
          <svg className="w-4.5 h-4.5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="9" />
            <rect x="14" y="3" width="7" height="5" />
            <rect x="14" y="12" width="7" height="9" />
            <rect x="3" y="16" width="7" height="5" />
          </svg>
          <span className="text-[8px] font-mono tracking-widest uppercase">Dashboard</span>
        </button>

        {/* Settings Tab Button */}
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-all duration-300 ${
            activeTab === 'settings' 
              ? 'text-neon-cyan text-glow-cyan' 
              : 'text-neon-dim hover:text-neon-text hover:bg-neon-muted/10'
          }`}
        >
          <svg className="w-4.5 h-4.5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span className="text-[8px] font-mono tracking-widest uppercase">Settings</span>
        </button>

      </nav>

    </div>
  )
}