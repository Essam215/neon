// src/main/ai/openai.js
const fs = require('fs')
const path = require('path')
const { app } = require('electron')
const configStore = require('../config/configStore')

/**
 * Validates and sanitizes the parsed OpenAI intent response against Wall 2 schema.
 */
function sanitizeIntent(parsed) {
  const schema = {
    commands: [],
    response: 'System processing completed.'
  }

  if (!parsed || typeof parsed !== 'object') {
    schema.commands.push({ action: 'talk', target: '' })
    return schema
  }

  // Validate Response
  if (parsed.response !== undefined && parsed.response !== null) {
    schema.response = String(parsed.response).trim()
  }

  // Backward compatibility: If OpenAI returns single command format, map to array
  if (parsed.action) {
    const act = parsed.action
    const tgt = parsed.target ? String(parsed.target).trim() : ''
    schema.commands.push({ action: act, target: tgt })
  }

  // Handle standard commands array
  if (Array.isArray(parsed.commands)) {
    parsed.commands.forEach(cmd => {
      if (cmd && typeof cmd === 'object') {
        const validActions = ['open_app', 'open_website', 'search_web', 'talk']
        const action = validActions.includes(cmd.action) ? cmd.action : 'talk'
        const target = cmd.target ? String(cmd.target).trim() : ''
        schema.commands.push({ action, target })
      }
    })
  }

  // Default fallback if no commands resolved
  if (schema.commands.length === 0) {
    schema.commands.push({ action: 'talk', target: '' })
  }

  return schema
}

/**
 * Route user text to GPT-4o for structured intent parsing.
 * Implements Wall 2: Output schema validation.
 */
async function queryGPT4o(prompt, history = []) {
  const apiKey = configStore.get('openaiApiKey')
  if (!apiKey) {
    throw new Error('OpenAI API key is not configured. Please add it in the Settings panel.')
  }

  const apps = configStore.get('apps') || {}
  const websites = configStore.get('websites') || {}
  const appKeys = Object.keys(apps).join(', ')
  const siteKeys = Object.keys(websites).join(', ')

  const SYSTEM_INSTRUCTION = `You are NEON, a futuristic cyberpunk AI Desktop Assistant.
You parse the user's intent and respond with a structured JSON action object supporting multi-command workflows.
Here is the strict list of whitelisted apps and websites you are allowed to launch:
Whitelisted Apps (key names): [${appKeys}]
Whitelisted Websites (key names): [${siteKeys}]

You MUST respond ONLY with a valid JSON object matching this schema:
{
  "commands": [
    {
      "action": "open_app" | "open_website" | "search_web" | "talk",
      "target": "string (the target key or search query)"
    }
  ],
  "response": "string (sleek, concise, conversational cyberpunk reply summarizing the execution)"
}

Rules:
1. For launching apps, action must be "open_app" and "target" MUST match the exact key from the Whitelisted Apps list (case-insensitive, e.g. "notepad").
2. For websites, action must be "open_website" and "target" MUST match the exact key from the Whitelisted Websites list (case-insensitive, e.g. "youtube").
3. If user wants to search, action is "search_web" and target is their raw search query.
4. For general chat or if the app/site is NOT in the lists, action is "talk", target is empty, and response holds your reply. Warn them politely that you can only open whitelisted shortcuts, and they can add custom ones in Settings!
5. Multi-command Workflow support: If the user requests multiple actions (e.g. "open notepad and visit youtube"), return multiple objects in the "commands" array in sequence!
6. Never return anything other than JSON. No markdown backticks, no wrap, just the raw JSON object.`

  // Format messages for OpenAI Chat API
  const messages = [
    { role: 'system', content: SYSTEM_INSTRUCTION }
  ]

  // Add history
  history.forEach(msg => {
    messages.push({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content
    })
  })

  // Add current query
  messages.push({ role: 'user', content: prompt })

  const endpoint = 'https://api.openai.com/v1/chat/completions'

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // gpt-4o-mini is ultra-fast, cheap, and perfect for intent parsing!
      messages,
      response_format: { type: 'json_object' }, // Hard force JSON output from OpenAI
      temperature: 0.2 // Lower temp for deterministic structured routing
    })
  })

  if (!response.ok) {
    const errorBody = await response.text()
    console.error('[OpenAI] API Error:', errorBody)
    throw new Error(`OpenAI API returned error: ${response.statusText}`)
  }

  const data = await response.json()
  
  try {
    const rawContent = data.choices[0].message.content.trim()
    console.log('[OpenAI] Raw response content:', rawContent)
    
    const parsed = JSON.parse(rawContent)
    
    // Strict schema compliance (Wall 2)
    return sanitizeIntent(parsed)
  } catch (err) {
    console.error('[OpenAI] Response parsing / validation failed:', err)
    throw new Error('Failed to validate AI intent schema.')
  }
}

/**
 * Transcribe speech to text using OpenAI Whisper API.
 * @param {Buffer} audioBuffer - Binary audio recorded by MediaRecorder
 */
async function transcribeWhisper(audioBuffer) {
  const apiKey = configStore.get('openaiApiKey')
  if (!apiKey) {
    throw new Error('OpenAI API key is not configured. Please add it in the Settings panel.')
  }

  console.log(`[Whisper] Transcribing audio buffer of size ${audioBuffer.length} bytes...`)

  // Save buffer to temporary file in the OS temp directory
  const tempDir = app.getPath('temp')
  const tempFilePath = path.join(tempDir, `neon_voice_${Date.now()}.webm`)
  fs.writeFileSync(tempFilePath, audioBuffer)

  try {
    // Read buffer back as a Blob for native fetch FormData submission
    const fileBuffer = fs.readFileSync(tempFilePath)
    const blob = new Blob([fileBuffer], { type: 'audio/webm' })

    const formData = new FormData()
    formData.append('file', blob, 'audio.webm')
    formData.append('model', 'whisper-1')

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    })

    // Clean up temp file
    try {
      fs.unlinkSync(tempFilePath)
    } catch (_) {}

    if (!response.ok) {
      const errText = await response.text()
      console.error('[Whisper] API error:', errText)
      throw new Error(`Whisper API error: ${response.statusText}`)
    }

    const result = await response.json()
    console.log(`[Whisper] Transcription result: "${result.text}"`)
    return result.text
  } catch (error) {
    // Ensure temp file cleanup in case of failure
    try {
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath)
      }
    } catch (_) {}
    throw error
  }
}

module.exports = {
  queryGPT4o,
  transcribeWhisper
}
