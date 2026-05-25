// src/main/commands/executor.js
const { shell } = require('electron')
const { exec } = require('child_process')
const configStore = require('../config/configStore')

function expandEnvVars(pathStr) {
  if (!pathStr) return ''
  return pathStr.replace(/%([^%]+)%/g, (_, name) => {
    return process.env[name] || process.env[name.toUpperCase()] || `%${name}%`
  })
}

/**
 * Launch an application if it is whitelisted in config.
 * Implements Wall 3: No raw user-supplied paths executed, only whitelisted keys.
 * @param {string} appKey - Whitelisted key from apps.json
 */
async function launchApp(appKey) {
  const apps = configStore.get('apps') || {}
  const targetKey = appKey.toLowerCase().trim()

  // STRICT WALL 3 VALIDATION
  if (!apps[targetKey]) {
    console.error(`[Executor] Safety Violation: Launch rejected. "${appKey}" is not in the apps whitelist.`)
    return {
      success: false,
      message: `I can't do that yet. "${appKey}" is not registered in my whitelist.`
    }
  }

  const rawPath = apps[targetKey]
  const expandedPath = expandEnvVars(rawPath)
  console.log(`[Executor] Safety Verified. Launching whitelisted app: "${targetKey}" -> "${expandedPath}"`)

  // Try Electron's native shell.openPath first (best for file paths & absolute executables)
  try {
    const err = await shell.openPath(expandedPath)
    if (!err) {
      return { success: true, message: `Successfully launched ${targetKey}.` }
    }
    console.warn(`[Executor] shell.openPath failed: "${err}". Trying child_process.exec fallback.`)
  } catch (error) {
    console.warn(`[Executor] shell.openPath exception:`, error)
  }

  // Fallback: child_process.exec (needed for standard commands like 'notepad.exe', 'explorer.exe' which are in path)
  // Since the path is resolved directly from the whitelist (not user text), this is completely safe!
  return new Promise((resolve) => {
    exec(`"${expandedPath}"`, (error) => {
      if (error) {
        console.error(`[Executor] exec failed for "${expandedPath}":`, error)
        resolve({
          success: false,
          message: `Could not launch ${targetKey}. Error: ${error.message}`
        })
      } else {
        resolve({ success: true, message: `Successfully launched ${targetKey}.` })
      }
    })
  })
}

/**
 * Open a website if it is whitelisted in config.
 * Implements Wall 3.
 * @param {string} siteKey - Whitelisted key from websites.json
 */
async function launchWebsite(siteKey) {
  const websites = configStore.get('websites') || {}
  const targetKey = siteKey.toLowerCase().trim()

  // STRICT WALL 3 VALIDATION
  if (!websites[targetKey]) {
    console.error(`[Executor] Safety Violation: Open rejected. "${siteKey}" is not in the websites whitelist.`)
    return {
      success: false,
      message: `I can't do that yet. "${siteKey}" is not registered in my whitelist.`
    }
  }

  let url = websites[targetKey]

  // Ensure it has a protocol
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url
  }

  console.log(`[Executor] Safety Verified. Opening whitelisted website: "${targetKey}" -> "${url}"`)

  try {
    await shell.openExternal(url)
    return { success: true, message: `Successfully opened ${targetKey} in your browser.` }
  } catch (error) {
    console.error(`[Executor] Failed to open URL "${url}":`, error)
    return { success: false, message: `Failed to open ${targetKey}. Error: ${error.message}` }
  }
}

/**
 * Perform a Google search safely.
 * @param {string} query - The search terms.
 */
async function searchWeb(query) {
  if (!query) return { success: false, message: 'Search query is empty.' }
  const encodedQuery = encodeURIComponent(query.trim())
  const url = `https://www.google.com/search?q=${encodedQuery}`
  
  console.log(`[Executor] Performing safe web search for: "${query}"`)
  try {
    await shell.openExternal(url)
    return { success: true, message: `Searching Google for "${query}"...` }
  } catch (error) {
    console.error(`[Executor] Failed to open search URL:`, error)
    return { success: false, message: `Failed to search. Error: ${error.message}` }
  }
}

module.exports = {
  launchApp,
  launchWebsite,
  searchWeb
}
