// src/renderer/components/ChatInterface.jsx
import React, { useState, useEffect, useRef } from 'react'

export default function ChatInterface({ messages, onSendMessage, assistantState, setAssistantState, config }) {
  const [inputText, setInputText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true)
  const chatEndRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Native Speech Synthesis (Text-to-Speech)
  const speakReply = (text) => {
    if (!isVoiceEnabled) return

    // Cancel current speech
    window.speechSynthesis.cancel()

    // Clean markdown formatting from text for cleaner speech
    const cleanText = text
      .replace(/[*#`_\-]/g, '')
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
      .substring(0, 300) // Keep speech reasonably concise

    const utterance = new SpeechSynthesisUtterance(cleanText)
    
    // Customize SAPI Voice from Config
    if (config.voiceName) {
      const voices = window.speechSynthesis.getVoices()
      const selectedVoice = voices.find(v => v.name === config.voiceName)
      if (selectedVoice) utterance.voice = selectedVoice
    }
    
    utterance.rate = config.voiceRate || 1.0
    
    utterance.onstart = () => {
      setAssistantState('speaking')
    }
    utterance.onend = () => {
      setAssistantState('idle')
    }
    utterance.onerror = () => {
      setAssistantState('idle')
    }

    window.speechSynthesis.speak(utterance)
  }

  // Monitor last message to trigger Speech Synthesis
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1]
      if (lastMsg.role === 'assistant' && assistantState === 'thinking') {
        setAssistantState('idle')
        speakReply(lastMsg.content)
      }
    }
  }, [messages])

  // Handle Form Submission
  const handleSubmit = (e) => {
    e.preventDefault()
    if (!inputText.trim()) return

    // Stop speaking if user types new message
    window.speechSynthesis.cancel()

    onSendMessage(inputText.trim())
    setInputText('')
  }

  // --- Voice Input (MediaRecorder + Whisper STT) ---
  const startRecording = async () => {
    try {
      window.speechSynthesis.cancel()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      audioChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        
        // Convert Blob to ArrayBuffer to send across IPC
        const arrayBuffer = await audioBlob.arrayBuffer()
        
        setAssistantState('thinking')
        
        try {
          const result = await window.electronAPI.transcribeAudio(arrayBuffer)
          if (result.success && result.text.trim()) {
            onSendMessage(result.text.trim())
          } else {
            console.warn('[ChatInterface] Transcription failed or empty.')
            setAssistantState('idle')
          }
        } catch (err) {
          console.error('[ChatInterface] Whisper transcription error:', err)
          setAssistantState('idle')
        }

        // Close media tracks
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      setAssistantState('listening')
    } catch (error) {
      console.error('[ChatInterface] Microphone access denied:', error)
      alert('Could not access microphone. Ensure microphone permissions are active.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  // Render glowing central orb styles
  const getOrbClass = () => {
    switch (assistantState) {
      case 'listening':
        return 'bg-neon-purple shadow-[0_0_35px_rgba(123,47,255,0.8)] border-neon-purple/40 animate-orb-listening'
      case 'thinking':
        return 'bg-neon-blue shadow-[0_0_35px_rgba(0,128,255,0.8)] border-neon-blue/40 animate-orb-thinking'
      case 'speaking':
        return 'bg-emerald-500 shadow-[0_0_35px_rgba(16,185,129,0.8)] border-emerald-500/40 animate-pulse'
      case 'idle':
      default:
        return 'bg-neon-cyan shadow-[0_0_30px_rgba(0,245,255,0.6)] border-neon-cyan/40 animate-orb-idle'
    }
  }

  return (
    <div className="w-full h-full flex flex-col justify-between overflow-hidden bg-transparent p-4 gap-4">

      {/* Central Visual Orb Area */}
      <div className="flex flex-col items-center justify-center pt-2 relative">
        <div className="relative flex items-center justify-center w-28 h-28">
          
          {/* Outer rotating decorative rings */}
          <div className={`absolute inset-0 rounded-full border border-dashed border-neon-cyan/15 animate-spin-slow`} />
          <div className="absolute w-[80%] h-[80%] rounded-full border border-neon-purple/5 animate-reverse-spin" />

          {/* Central Active Orb */}
          <div
            onClick={toggleRecording}
            className={`w-14 h-14 rounded-full border cursor-pointer flex items-center justify-center transition-all duration-500 z-10 ${getOrbClass()}`}
          >
            <span className="text-neon-dark text-lg font-bold font-mono">
              {assistantState === 'listening' ? '●' : 'N'}
            </span>
          </div>
        </div>

        {/* Dynamic Telemetry Status */}
        <div className="flex flex-col items-center gap-1 mt-3">
          <span className="text-[10px] font-mono tracking-[0.25em] text-neon-dim uppercase">
            NEON STATUS
          </span>
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${
              assistantState === 'listening' ? 'bg-neon-purple' :
              assistantState === 'thinking' ? 'bg-neon-blue animate-pulse' :
              assistantState === 'speaking' ? 'bg-emerald-500 animate-pulse' :
              'bg-neon-cyan'
            }`} />
            <span className="text-xs font-mono font-medium tracking-wide uppercase text-neon-text">
              {assistantState === 'listening' ? 'LISTENING (WHISPER)...' :
               assistantState === 'thinking' ? 'PARSING INTENTS (GPT-4O)...' :
               assistantState === 'speaking' ? 'SPEECH SAPI FEEDBACK...' :
               'CORE ONLINE (IDLE)'}
            </span>
          </div>
        </div>

        {/* Equalizer Visualizer (speaking state only) */}
        {assistantState === 'speaking' && (
          <div className="flex items-end gap-1.5 h-6 mt-2">
            <div className="w-1 bg-emerald-500 voice-wave-bar h-5 rounded-full" />
            <div className="w-1 bg-emerald-500 voice-wave-bar h-6 rounded-full" />
            <div className="w-1 bg-emerald-500 voice-wave-bar h-4 rounded-full" />
            <div className="w-1 bg-emerald-500 voice-wave-bar h-6 rounded-full" />
            <div className="w-1 bg-emerald-500 voice-wave-bar h-5 rounded-full" />
          </div>
        )}
      </div>

      {/* Main Chat Logger */}
      <div className="flex-1 overflow-y-auto px-1 flex flex-col gap-3 max-h-[300px] min-h-[140px] pr-1.5">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 border border-neon-border/20 rounded-xl bg-neon-dark/40 backdrop-blur">
            <p className="text-xs text-neon-dim leading-relaxed uppercase tracking-wider font-mono">
              Welcome to NEON.
            </p>
            <p className="text-[10px] text-neon-dim/60 leading-relaxed mt-2 uppercase tracking-wide">
              Initiate connection by voice or text.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`flex flex-col max-w-[85%] ${
                msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              {/* Timestamp/User tag */}
              <span className="text-[8px] font-mono text-neon-dim/60 uppercase tracking-widest mb-0.5">
                {msg.role === 'user' ? 'USER' : 'NEON CORE'}
              </span>

              {/* Message Bubble */}
              <div
                className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed break-words font-sans border shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-neon-blue/10 border-neon-blue/30 text-neon-text rounded-tr-none shadow-[0_0_10px_rgba(0,128,255,0.05)]'
                    : 'bg-neon-dark/95 border-neon-cyan/20 text-neon-text rounded-tl-none shadow-[0_0_10px_rgba(0,245,255,0.05)]'
                }`}
              >
                {/* Format paragraphs / lists simply */}
                <p className="whitespace-pre-wrap font-sans">
                  {msg.content}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Dock Controls / Chat Input Form */}
      <form onSubmit={handleSubmit} className="w-full flex items-center gap-2 no-drag-region">
        
        {/* Toggle TTS Voice feedback */}
        <button
          type="button"
          onClick={() => {
            setIsVoiceEnabled(!isVoiceEnabled)
            if (isVoiceEnabled) window.speechSynthesis.cancel()
          }}
          title={isVoiceEnabled ? 'Mute vocal feedback' : 'Unmute vocal feedback'}
          className={`p-2.5 rounded-xl border transition-all duration-200 ${
            isVoiceEnabled 
              ? 'border-neon-cyan/30 text-neon-cyan bg-neon-cyan/5 hover:bg-neon-cyan/10' 
              : 'border-neon-border text-neon-dim hover:text-neon-text hover:bg-neon-muted/20'
          }`}
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            {isVoiceEnabled ? (
              // Speaker High icon
              <path d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18.01,19.86 21,16.28 21,12C21,7.72 18.01,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.77 16.5,12M3,9V15H7L12,20V4L7,9H3Z" />
            ) : (
              // Speaker Off icon
              <path d="M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18.01,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,11.2 16.19,10.47 15.69,9.93L17.18,8.44C18.03,9.44 18.5,10.66 18.5,12C18.5,13.34 18.03,14.56 17.18,15.56L15.69,14.07C16.19,13.53 16.5,12.8 16.5,12M14,7.97C14.5,8.28 14.95,8.72 15.25,9.27L12,6V7.97Z" />
            )}
          </svg>
        </button>

        {/* Message Input Box */}
        <div className="flex-1 relative flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isRecording}
            placeholder={isRecording ? 'Listening via Whisper...' : 'Direct connection prompt...'}
            className="w-full bg-neon-dark/80 border border-neon-border/60 hover:border-neon-cyan/30 focus:border-neon-cyan/50 focus:outline-none rounded-xl py-2.5 pl-4 pr-10 text-xs transition-all duration-200 font-mono tracking-wide text-neon-text"
          />
          
          {/* Submit/Enter Indicator */}
          <button
            type="submit"
            className="absolute right-2 text-neon-dim hover:text-neon-cyan transition-all"
            disabled={isRecording || !inputText.trim()}
          >
            <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>

        {/* Microphone/Whisper Trigger Button */}
        <button
          type="button"
          onClick={toggleRecording}
          title={isRecording ? 'Click to stop transcribing' : 'Click to speak (Whisper)'}
          className={`p-2.5 rounded-xl border flex items-center justify-center transition-all duration-300 ${
            isRecording
              ? 'bg-neon-purple/20 border-neon-purple text-neon-purple shadow-[0_0_12px_rgba(123,47,255,0.4)] animate-pulse'
              : 'border-neon-border text-neon-dim hover:text-neon-cyan hover:bg-neon-cyan/5 hover:border-neon-cyan/30'
          }`}
        >
          <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
            <path d="M12 1v10M19 10v2a7 7 0 01-14 0v-2M12 21v2M8 23h8" />
            <rect x="9" y="5" width="6" height="10" rx="3" fill="none" />
          </svg>
        </button>

      </form>

    </div>
  )
}
