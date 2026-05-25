// electron.js
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')

// Initialize Config Store
const configStore = require('./src/main/config/configStore')
configStore.init()

const executor = require('./src/main/commands/executor')
const openai = require('./src/main/ai/openai')

const isDev = process.env.NODE_ENV !== 'production'
let win = null

function createWindow() {
  win = new BrowserWindow({
    width: 420,
    height: 680,
    frame: false,           // frameless — NEON has its own chrome
    transparent: true,      // allows our dark rounded UI
    resizable: false,
    alwaysOnTop: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // security: renderer can't access Node
      nodeIntegration: false,   // security: no direct Node in renderer
      sandbox: false            // needed for preload to work
    },
    icon: path.join(__dirname, 'public/assets/icon.png')
  })

  // In dev, load from Vite dev server
  // In prod, load the built index.html
  if (isDev) {
    win.loadURL('http://localhost:5173')
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    win.loadFile(path.join(__dirname, 'dist/index.html'))
  }

  win.on('closed', () => {
    win = null
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// IPC Window Controls
ipcMain.on('neon:minimize', () => {
  if (win) win.minimize()
})

ipcMain.on('neon:close', () => {
  if (win) win.close()
})

ipcMain.handle('neon:toggle-always-on-top', () => {
  if (win) {
    const isTop = win.isAlwaysOnTop()
    win.setAlwaysOnTop(!isTop)
    return !isTop
  }
  return false
})

// IPC Configuration Management
ipcMain.handle('neon:get-config', () => {
  return configStore.get()
})

ipcMain.handle('neon:save-config', (event, payload) => {
  return configStore.updateConfig(payload)
})

// IPC Whisper Audio Transcribing
ipcMain.handle('neon:transcribe', async (event, arrayBuffer) => {
  console.log('[NEON Main] received audio transcription request')
  try {
    const buffer = Buffer.from(arrayBuffer)
    const text = await openai.transcribeWhisper(buffer)
    return { success: true, text }
  } catch (error) {
    console.error('[NEON Main] Transcription failed:', error)
    return { success: false, error: error.message }
  }
})

// Helper to parse and execute single local commands in offline mode
async function runLocalCommand(queryPart) {
  const cleanPart = queryPart.trim().toLowerCase()
  const apps = configStore.get('apps') || {}
  const websites = configStore.get('websites') || {}

  // Check Apps
  const appMatch = queryPart.match(/^(?:open|launch|start|run)\s+(.+)$/i)
  if (appMatch) {
    const target = appMatch[1].trim().toLowerCase()
    if (apps[target]) {
      const execRes = await executor.launchApp(target)
      return { 
        success: execRes.success, 
        action: 'open_app', 
        target, 
        message: execRes.success ? `Launched app "${target}"` : execRes.message 
      }
    }
  }

  // Check Websites
  const siteMatch = queryPart.match(/^(?:go\s+to|visit|open|launch)\s+(.+)$/i)
  if (siteMatch) {
    const target = siteMatch[1].trim().toLowerCase()
    if (websites[target]) {
      const execRes = await executor.launchWebsite(target)
      return { 
        success: execRes.success, 
        action: 'open_website', 
        target, 
        message: execRes.success ? `Opened website "${target}"` : execRes.message 
      }
    }
  }

  // Check Search
  const searchMatch = queryPart.match(/^(?:search(?:\s+for)?|google)\s+(.+)$/i)
  if (searchMatch) {
    const target = searchMatch[1]
    await executor.searchWeb(target)
    return { 
      success: true, 
      action: 'search_web', 
      target, 
      message: `Searched Google for "${target}"` 
    }
  }

  return null
}

// IPC Command & AI Router (Wall 1 Interface)
ipcMain.handle('neon:command', async (event, payload) => {
  const { query, history } = payload
  console.log('[NEON Main] received text query:', query)

  if (!query || typeof query !== 'string') {
    return {
      status: 'ok',
      type: 'chat',
      action: 'talk',
      target: '',
      response: 'Core alert: input is blank.'
    }
  }

  const cleanQuery = query.trim().toLowerCase()
  const apiKey = configStore.get('openaiApiKey')

  // --- OFFLINE / LOCAL COMMAND INTERCEPTION (IF API KEY IS MISSING) ---
  if (!apiKey) {
    console.log('[NEON Main] No API Key. Attempting local command matching.')
    
    // Split command sequence by "and", "then", or commas for Phase 6 multi-commands
    const parts = query.split(/\b(?:and|then)\b/i).map(p => p.trim()).filter(Boolean)
    
    if (parts.length > 1) {
      console.log(`[NEON Main] Multi-command sequence detected offline with ${parts.length} commands.`)
      const results = []
      for (let i = 0; i < parts.length; i++) {
        const runRes = await runLocalCommand(parts[i])
        if (runRes) {
          results.push(runRes.message)
          // Phase 6: Sequential run with short delay (800ms) for visual feedback
          if (i < parts.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 800))
          }
        }
      }

      if (results.length > 0) {
        return {
          status: 'ok',
          type: 'command',
          action: 'multi_command',
          target: '',
          response: `Executing offline multi-command workflow:\n• ` + results.join('\n• ')
        }
      }
    } else {
      // Single command offline matching
      const runRes = await runLocalCommand(query)
      if (runRes) {
        return {
          status: 'ok',
          type: 'command',
          action: runRes.action,
          target: runRes.target,
          response: runRes.message
        }
      }
    }

    // Return friendly local fallback message
    return {
      status: 'ok',
      type: 'chat',
      action: 'talk',
      target: '',
      response: `Greetings, user. I am in offline local command mode. 
To unlock my full OpenAI GPT-4o conversational brain and Whisper voice recognition, please configure a valid **OpenAI API Key** in the **Settings** panel.

Currently, you can type exact commands like:
• \`open notepad\`
• \`open chrome\`
• \`open notepad and open chrome\` (Multi-command workflow)
• \`go to github\`
• \`search space travel\``
    }
  }

  // --- ONLINE MODE: ROUTE TO OPENAI GPT-4o INTENT PARSER ---
  try {
    // 1. Query GPT-4o Intent Parser (Wall 2 schema validation is completed inside queryGPT4o)
    const intent = await openai.queryGPT4o(query, history)
    console.log('[NEON Main] Validated Intent Schema:', intent)

    const { commands, response } = intent
    const results = []

    // 2. Loop and execute sequentially (Phase 6 Multi-command Workflow with delay feedback)
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i]
      const { action, target } = cmd

      if (action === 'open_app') {
        const execRes = await executor.launchApp(target)
        results.push(execRes.success ? `Launched whitelisted app "${target}"` : execRes.message)
      } else if (action === 'open_website') {
        const execRes = await executor.launchWebsite(target)
        results.push(execRes.success ? `Opened whitelisted website "${target}"` : execRes.message)
      } else if (action === 'search_web') {
        const execRes = await executor.searchWeb(target)
        results.push(`Searched Google for "${target}"`)
      }

      // Phase 6: Sequential run with short delay (800ms) for visual feedback
      if (i < commands.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 800))
      }
    }

    // Determine return response details
    const isActionRun = commands.some(c => c.action !== 'talk')
    
    return {
      status: 'ok',
      type: isActionRun ? 'command' : 'chat',
      action: commands.length > 1 ? 'multi_command' : commands[0].action,
      target: commands.length > 1 ? '' : commands[0].target,
      response: response || `Workflow completed: ${results.join(', ')}`
    }

  } catch (error) {
    console.error('[NEON Main] OpenAI Chat Query failed:', error)
    return {
      status: 'ok',
      type: 'chat',
      action: 'talk',
      target: '',
      response: `Core system error: ${error.message}. Please verify your API Key and internet connection in Settings.`
    }
  }
})