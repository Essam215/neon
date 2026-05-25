// src/main/ai/gemini.js
const configStore = require('../config/configStore')

// System prompt defining NEON's personality
const SYSTEM_INSTRUCTION = `You are NEON, a sleek, futuristic cyberpunk AI Desktop Assistant.
Your interface is dark, glowing cyan, and ultra-modern.
You were created to help the user manage their desktop environment, answer technical questions, and converse in a smart, concise, and slightly cool/technical manner.
Keep your answers relatively short, professional, yet styled with cyberpunk flavor. Use developer terms occasionally but remain highly helpful.
Do not use bullet points excessively unless needed. Respond using markdown format if you write code blocks.
You can help the user launch apps like Notepad, Chrome, Spotify, Discord, Explorer and websites like YouTube, Twitch, GitHub, Google. If they ask you to launch one of these, let them know you are launching it.`

/**
 * Send a message with history to the Gemini API using standard fetch.
 * @param {string} prompt - The latest user prompt.
 * @param {Array} history - Array of previous messages: [{ role: 'user'|'model', text: '...' }]
 */
async function queryGemini(prompt, history = []) {
  const apiKey = configStore.get('geminiApiKey')
  
  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Please add it in the Settings panel.')
  }

  // Format history for the Gemini API
  const contents = []
  history.forEach(msg => {
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    })
  })

  // Add the current prompt
  contents.push({
    role: 'user',
    parts: [{ text: prompt }]
  })

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents,
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }]
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 800
      }
    })
  })

  if (!response.ok) {
    const errorBody = await response.text()
    console.error('[Gemini] API error response:', errorBody)
    let errMsg = `API error (${response.status})`
    try {
      const parsed = JSON.parse(errorBody)
      if (parsed.error && parsed.error.message) {
        errMsg = parsed.error.message
      }
    } catch (_) {}
    throw new Error(`Gemini API returned error: ${errMsg}`)
  }

  const data = await response.json()
  
  try {
    const text = data.candidates[0].content.parts[0].text
    return text
  } catch (err) {
    console.error('[Gemini] Failed to parse API response:', data, err)
    throw new Error('Failed to parse response from Gemini API.')
  }
}

module.exports = {
  queryGemini
}
