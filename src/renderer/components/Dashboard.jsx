// src/renderer/components/Dashboard.jsx
import React, { useState, useEffect } from 'react'

export default function Dashboard({ config, onSendMessage, assistantState }) {
  const [cpuUsage, setCpuUsage] = useState(12)
  const [memoryUsage, setMemoryUsage] = useState(38)
  const [uptime, setUptime] = useState('00:00:00')

  const appKeys = Object.keys(config.apps || {})
  const siteKeys = Object.keys(config.websites || {})

  // Dynamic system stats simulation to keep NEON feeling "alive"
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuUsage(prev => {
        const delta = Math.floor(Math.random() * 9) - 4
        return Math.max(5, Math.min(65, prev + delta))
      })
      
      setMemoryUsage(prev => {
        const delta = Math.floor(Math.random() * 3) - 1
        return Math.max(30, Math.min(50, prev + delta))
      })
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  // Timer simulation
  useEffect(() => {
    const startTime = Date.now()
    const interval = setInterval(() => {
      const diff = Date.now() - startTime
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0')
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0')
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
      setUptime(`${h}:${m}:${s}`)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const handleLaunch = (key, type) => {
    // Stop speech if speaking
    window.speechSynthesis.cancel()
    
    // Triggers execution via the exact same secure query channel!
    const query = type === 'app' ? `open ${key}` : `visit ${key}`
    onSendMessage(query)
  }

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-transparent p-4 gap-4 pr-3.5">
      
      {/* Telemetry Display Panel */}
      <div className="w-full glass-card rounded-xl p-3 border border-neon-border/40 flex flex-col gap-2 shadow-[0_0_10px_rgba(0,245,255,0.02)]">
        <div className="flex items-center justify-between border-b border-neon-border/30 pb-1.5">
          <span className="text-[9px] font-mono text-neon-cyan uppercase tracking-[0.2em] font-semibold text-glow-cyan">
            TELEMETRY SENSORS
          </span>
          <span className="text-[8px] font-mono text-neon-dim uppercase tracking-wider">
            UPTIME: {uptime}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-1">
          {/* CPU Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-neon-dim">CPU CORE:</span>
              <span className="text-neon-text font-bold">{cpuUsage}%</span>
            </div>
            <div className="w-full h-1.5 bg-neon-dark border border-neon-border/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-neon-blue transition-all duration-1000 ease-out" 
                style={{ width: `${cpuUsage}%` }}
              />
            </div>
          </div>

          {/* Memory Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-neon-dim">RAM LOAD:</span>
              <span className="text-neon-text font-bold">{memoryUsage}%</span>
            </div>
            <div className="w-full h-1.5 bg-neon-dark border border-neon-border/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-neon-cyan transition-all duration-1000 ease-out" 
                style={{ width: `${memoryUsage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main launchpad grid */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto min-h-[300px]">
        
        {/* Apps whitelisted group */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-mono text-neon-cyan uppercase tracking-widest font-semibold">
              WHITELISTED APPLICATIONS ({appKeys.length})
            </h2>
            <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan shadow-[0_0_5px_rgba(0,245,255,0.8)]" />
          </div>
          
          {appKeys.length === 0 ? (
            <p className="text-[10px] text-neon-dim italic font-mono uppercase bg-neon-dark/40 border border-neon-border/20 p-4 rounded-lg text-center">
              No whitelisted apps registered. Add them in Settings!
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {appKeys.map(key => (
                <button
                  key={key}
                  onClick={() => handleLaunch(key, 'app')}
                  disabled={assistantState === 'thinking'}
                  className="glass-card rounded-lg p-2.5 flex items-center justify-between group text-left cursor-pointer no-drag-region"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="w-6 h-6 rounded bg-neon-blue/15 border border-neon-blue/25 flex items-center justify-center text-[10px] font-mono font-bold text-neon-blue uppercase group-hover:bg-neon-blue group-hover:text-neon-dark transition-all">
                      {key.substring(0, 2)}
                    </span>
                    <span className="text-xs font-mono text-neon-text font-medium truncate uppercase tracking-wide group-hover:text-neon-cyan transition-colors">
                      {key}
                    </span>
                  </div>
                  
                  {/* Arrow Indicator */}
                  <svg className="w-3.5 h-3.5 opacity-30 group-hover:opacity-100 group-hover:text-neon-cyan transform group-hover:translate-x-0.5 transition-all fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Websites whitelisted group */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-mono text-neon-purple uppercase tracking-widest font-semibold">
              WHITELISTED WEBSITES ({siteKeys.length})
            </h2>
            <span className="w-1.5 h-1.5 rounded-full bg-neon-purple shadow-[0_0_5px_rgba(123,47,255,0.8)]" />
          </div>

          {siteKeys.length === 0 ? (
            <p className="text-[10px] text-neon-dim italic font-mono uppercase bg-neon-dark/40 border border-neon-border/20 p-4 rounded-lg text-center">
              No whitelisted websites registered. Add them in Settings!
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {siteKeys.map(key => (
                <button
                  key={key}
                  onClick={() => handleLaunch(key, 'website')}
                  disabled={assistantState === 'thinking'}
                  className="glass-card rounded-lg p-2.5 flex items-center justify-between group text-left cursor-pointer no-drag-region"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="w-6 h-6 rounded bg-neon-purple/15 border border-neon-purple/25 flex items-center justify-center text-[10px] font-mono font-bold text-neon-purple uppercase group-hover:bg-neon-purple group-hover:text-neon-dark transition-all">
                      {key.substring(0, 2)}
                    </span>
                    <span className="text-xs font-mono text-neon-text font-medium truncate uppercase tracking-wide group-hover:text-neon-purple transition-colors">
                      {key}
                    </span>
                  </div>

                  {/* Arrow Indicator */}
                  <svg className="w-3.5 h-3.5 opacity-30 group-hover:opacity-100 group-hover:text-neon-purple transform group-hover:translate-x-0.5 transition-all fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  )
}
