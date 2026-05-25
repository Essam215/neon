// src/renderer/components/Settings.jsx
import React, { useState, useEffect } from 'react'

export default function Settings({ config, onSaveConfig }) {
  const [apiKey, setApiKey] = useState(config.openaiApiKey || '')
  const [showKey, setShowKey] = useState(false)
  
  // App Form State
  const [appKey, setAppKey] = useState('')
  const [appPath, setAppPath] = useState('')
  
  // Site Form State
  const [siteKey, setSiteKey] = useState('')
  const [siteUrl, setSiteUrl] = useState('')
  
  // Voice states
  const [voices, setVoices] = useState([])
  const [selectedVoiceName, setSelectedVoiceName] = useState(config.voiceName || '')
  const [voiceRate, setVoiceRate] = useState(config.voiceRate || 1.0)

  // Load standard system Speech Synthesis voices
  useEffect(() => {
    const loadVoices = () => {
      const systemVoices = window.speechSynthesis.getVoices()
      setVoices(systemVoices)
    }

    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
  }, [])

  // Propagate API Key updates
  const handleSaveApiKey = () => {
    onSaveConfig({ openaiApiKey: apiKey.trim() })
    alert('API Key updated successfully!')
  }

  // App Add/Delete
  const handleAddApp = (e) => {
    e.preventDefault()
    if (!appKey.trim() || !appPath.trim()) return

    const updatedApps = {
      ...(config.apps || {}),
      [appKey.trim().toLowerCase()]: appPath.trim()
    }
    
    onSaveConfig({ apps: updatedApps })
    setAppKey('')
    setAppPath('')
  }

  const handleDeleteApp = (key) => {
    const updatedApps = { ...(config.apps || {}) }
    delete updatedApps[key]
    onSaveConfig({ apps: updatedApps })
  }

  // Website Add/Delete
  const handleAddWebsite = (e) => {
    e.preventDefault()
    if (!siteKey.trim() || !siteUrl.trim()) return

    const updatedSites = {
      ...(config.websites || {}),
      [siteKey.trim().toLowerCase()]: siteUrl.trim()
    }

    onSaveConfig({ websites: updatedSites })
    setSiteKey('')
    setSiteUrl('')
  }

  const handleDeleteWebsite = (key) => {
    const updatedSites = { ...(config.websites || {}) }
    delete updatedSites[key]
    onSaveConfig({ websites: updatedSites })
  }

  // Voice updates
  const handleVoiceChange = (e) => {
    const vName = e.target.value
    setSelectedVoiceName(vName)
    onSaveConfig({ voiceName: vName })
  }

  const handleRateChange = (e) => {
    const rate = parseFloat(e.target.value)
    setVoiceRate(rate)
    onSaveConfig({ voiceRate: rate })
  }

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto bg-transparent p-4 gap-6 pr-3 text-xs tracking-wide no-drag-region min-h-[460px]">
      
      {/* 1. API Configurations */}
      <div className="flex flex-col gap-2">
        <h2 className="text-[10px] font-mono text-neon-cyan uppercase font-semibold tracking-wider">
          OpenAI API Authorization
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex-1 relative flex items-center">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-proj-..."
              className="w-full bg-neon-dark/80 border border-neon-border/60 rounded-lg py-2 pl-3 pr-8 font-mono text-[10px] focus:outline-none focus:border-neon-cyan/40"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2.5 text-neon-dim hover:text-neon-cyan transition-all"
            >
              {showKey ? 'MUTE' : 'SHOW'}
            </button>
          </div>
          <button
            onClick={handleSaveApiKey}
            className="px-3 py-2 bg-neon-cyan/15 border border-neon-cyan/30 text-neon-cyan font-bold rounded-lg hover:bg-neon-cyan hover:text-neon-dark transition-all duration-200"
          >
            SAVE
          </button>
        </div>
        <span className="text-[9px] text-neon-dim font-mono leading-relaxed">
          Required for conversational GPT-4o intelligence and high-accuracy Whisper Speech-To-Text.
        </span>
      </div>

      {/* 2. Voice Configuration */}
      <div className="flex flex-col gap-3.5 border-t border-neon-border/20 pt-4">
        <h2 className="text-[10px] font-mono text-neon-cyan uppercase font-semibold tracking-wider">
          Speech SAPI Synthesis Settings
        </h2>
        
        <div className="flex flex-col gap-2.5">
          {/* Active Voice Dropdown */}
          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-mono text-neon-dim">SELECT SYNTHESIS VOICE:</label>
            <select
              value={selectedVoiceName}
              onChange={handleVoiceChange}
              className="bg-neon-dark border border-neon-border/60 rounded-lg py-1.5 px-2 text-[10px] text-neon-text focus:outline-none focus:border-neon-cyan/40"
            >
              <option value="">Default System Voice</option>
              {voices.map((v, i) => (
                <option key={i} value={v.name}>{v.name} ({v.lang})</option>
              ))}
            </select>
          </div>

          {/* Voice Speed Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[9px] font-mono text-neon-dim">
              <span>VOCAL SPEED RATE:</span>
              <span className="text-neon-cyan font-bold">{voiceRate}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={voiceRate}
              onChange={handleRateChange}
              className="w-full accent-neon-cyan bg-neon-dark rounded-lg h-1 appearance-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* 3. Whitelisted Apps Manager */}
      <div className="flex flex-col gap-3 border-t border-neon-border/20 pt-4">
        <h2 className="text-[10px] font-mono text-neon-cyan uppercase font-semibold tracking-wider">
          Wall 3 — Applications Whitelist
        </h2>

        {/* Existing whitelisted items */}
        <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto pr-1">
          {Object.keys(config.apps || {}).length === 0 ? (
            <p className="text-[9px] text-neon-dim font-mono italic">No apps registered.</p>
          ) : (
            Object.entries(config.apps || {}).map(([key, p]) => (
              <div key={key} className="flex items-center justify-between border border-neon-border/20 p-2 rounded bg-neon-dark/40 font-mono text-[9px]">
                <div className="overflow-hidden pr-2">
                  <span className="text-neon-cyan font-bold">{key}</span>
                  <span className="text-neon-dim mx-1.5">→</span>
                  <span className="text-neon-text font-normal truncate block">{p}</span>
                </div>
                <button
                  onClick={() => handleDeleteApp(key)}
                  className="text-red-400 hover:text-red-500 font-bold px-1.5 transition-colors"
                >
                  DEL
                </button>
              </div>
            ))
          )}
        </div>

        {/* New App Registration Form */}
        <form onSubmit={handleAddApp} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Alias Key (e.g. notepad)"
              value={appKey}
              onChange={(e) => setAppKey(e.target.value)}
              className="flex-1 bg-neon-dark border border-neon-border/60 rounded px-2.5 py-1.5 font-mono text-[10px] focus:outline-none focus:border-neon-cyan/40"
            />
            <input
              type="text"
              placeholder="App Path / Exe (e.g. notepad.exe)"
              value={appPath}
              onChange={(e) => setAppPath(e.target.value)}
              className="flex-[2] bg-neon-dark border border-neon-border/60 rounded px-2.5 py-1.5 font-mono text-[10px] focus:outline-none focus:border-neon-cyan/40"
            />
          </div>
          <button
            type="submit"
            className="w-full py-1.5 bg-neon-blue/15 border border-neon-blue/30 text-neon-blue font-bold rounded-lg hover:bg-neon-blue hover:text-neon-dark transition-all duration-200 uppercase font-mono tracking-widest text-[9px]"
          >
            Add Application Whitelist Key
          </button>
        </form>
      </div>

      {/* 4. Whitelisted Websites Manager */}
      <div className="flex flex-col gap-3 border-t border-neon-border/20 pt-4 pb-6">
        <h2 className="text-[10px] font-mono text-neon-purple uppercase font-semibold tracking-wider">
          Wall 3 — Websites Whitelist
        </h2>

        {/* Existing whitelisted sites */}
        <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto pr-1">
          {Object.keys(config.websites || {}).length === 0 ? (
            <p className="text-[9px] text-neon-dim font-mono italic">No websites registered.</p>
          ) : (
            Object.entries(config.websites || {}).map(([key, u]) => (
              <div key={key} className="flex items-center justify-between border border-neon-border/20 p-2 rounded bg-neon-dark/40 font-mono text-[9px]">
                <div className="overflow-hidden pr-2">
                  <span className="text-neon-purple font-bold">{key}</span>
                  <span className="text-neon-dim mx-1.5">→</span>
                  <span className="text-neon-text font-normal truncate block">{u}</span>
                </div>
                <button
                  onClick={() => handleDeleteWebsite(key)}
                  className="text-red-400 hover:text-red-500 font-bold px-1.5 transition-colors"
                >
                  DEL
                </button>
              </div>
            ))
          )}
        </div>

        {/* New Website Registration Form */}
        <form onSubmit={handleAddWebsite} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Alias Key (e.g. twitch)"
              value={siteKey}
              onChange={(e) => setSiteKey(e.target.value)}
              className="flex-1 bg-neon-dark border border-neon-border/60 rounded px-2.5 py-1.5 font-mono text-[10px] focus:outline-none focus:border-neon-cyan/40"
            />
            <input
              type="text"
              placeholder="URL (e.g. twitch.tv)"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              className="flex-[2] bg-neon-dark border border-neon-border/60 rounded px-2.5 py-1.5 font-mono text-[10px] focus:outline-none focus:border-neon-cyan/40"
            />
          </div>
          <button
            type="submit"
            className="w-full py-1.5 bg-neon-purple/15 border border-neon-purple/30 text-neon-purple font-bold rounded-lg hover:bg-neon-purple hover:text-neon-dark transition-all duration-200 uppercase font-mono tracking-widest text-[9px]"
          >
            Add Website Whitelist Key
          </button>
        </form>
      </div>

    </div>
  )
}
