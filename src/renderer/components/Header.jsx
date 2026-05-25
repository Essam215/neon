// src/renderer/components/Header.jsx
import React, { useState, useEffect } from 'react'

export default function Header() {
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false)

  const handleMinimize = () => {
    window.electronAPI.minimize()
  }

  const handleClose = () => {
    window.electronAPI.close()
  }

  const handleToggleTop = async () => {
    const nextState = await window.electronAPI.toggleAlwaysOnTop()
    setIsAlwaysOnTop(nextState)
  }

  return (
    <header className="w-full h-12 flex items-center justify-between px-4 border-b border-neon-border/40 select-none drag-region relative bg-neon-dark/90 backdrop-blur-md rounded-t-2xl z-50">
      
      {/* Brand Identity / Logo */}
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse shadow-[0_0_8px_rgba(0,245,255,0.8)]" />
        <span className="text-xs font-semibold tracking-[0.25em] text-neon-text/90 uppercase text-glow-cyan">
          NEON
        </span>
        <span className="text-[9px] font-mono text-neon-dim border border-neon-cyan/20 px-1 rounded uppercase bg-neon-cyan/5">
          v0.2.0
        </span>
      </div>

      {/* Title drag hint */}
      <div className="absolute left-1/2 -translate-x-1/2 text-[10px] font-mono text-neon-dim/60 tracking-widest hidden md:block">
        SYSTEM CONSOLE
      </div>

      {/* Frameless window controls */}
      <div className="flex items-center gap-1.5 no-drag-region">
        {/* Always on top toggle */}
        <button
          onClick={handleToggleTop}
          title={isAlwaysOnTop ? 'Unpin window' : 'Pin window always on top'}
          className={`p-1.5 rounded transition-all duration-200 group ${
            isAlwaysOnTop 
              ? 'text-neon-cyan bg-neon-cyan/10 border border-neon-cyan/30' 
              : 'text-neon-dim hover:text-neon-cyan hover:bg-neon-muted/20 border border-transparent'
          }`}
        >
          <svg
            className="w-3.5 h-3.5 fill-current"
            viewBox="0 0 24 24"
          >
            {isAlwaysOnTop ? (
              // Active Pin icon
              <path d="M16,12V4H17V2H7V4H8V12L6,14V16H11.2V22H12.8V16H18V14L16,12M8.8,14L10,12.8V4H14V12.8L15.2,14H8.8Z" />
            ) : (
              // Inactive Pin icon
              <path d="M16 12V4H17V2H7V4H8V12L6 14V16H11.2V22H12.8V16H18V14L16 12Z" />
            )}
          </svg>
        </button>

        {/* Minimize Button */}
        <button
          onClick={handleMinimize}
          title="Minimize"
          className="p-1.5 rounded text-neon-dim hover:text-neon-cyan hover:bg-neon-muted/20 border border-transparent transition-all duration-200"
        >
          <svg
            className="w-3.5 h-3.5 stroke-current stroke-2"
            fill="none"
            viewBox="0 0 24 24"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        {/* Close Button */}
        <button
          onClick={handleClose}
          title="Close NEON"
          className="p-1.5 rounded text-neon-dim hover:text-red-500 hover:bg-red-500/10 border border-transparent transition-all duration-200"
        >
          <svg
            className="w-3.5 h-3.5 stroke-current stroke-2"
            fill="none"
            viewBox="0 0 24 24"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

    </header>
  )
}
