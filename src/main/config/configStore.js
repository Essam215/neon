// src/main/config/configStore.js
const fs = require('fs')
const path = require('path')
const { app } = require('electron')

let configPath = ''
let config = {
  openaiApiKey: '',
  apps: {},
  websites: {},
  voiceEnabled: true,
  voiceName: '',
  voiceRate: 1.0
}

function initStore() {
  const userDataPath = app.getPath('userData')
  configPath = path.join(userDataPath, 'neon-config.json')

  // Load defaults
  let defaultApps = {}
  let defaultWebsites = {}

  try {
    const appsRaw = fs.readFileSync(path.join(__dirname, 'apps.json'), 'utf8')
    defaultApps = JSON.parse(appsRaw)
  } catch (err) {
    console.error('[ConfigStore] Error reading default apps.json:', err)
  }

  try {
    const websitesRaw = fs.readFileSync(path.join(__dirname, 'websites.json'), 'utf8')
    defaultWebsites = JSON.parse(websitesRaw)
  } catch (err) {
    console.error('[ConfigStore] Error reading default websites.json:', err)
  }

  config.apps = defaultApps
  config.websites = defaultWebsites

  if (fs.existsSync(configPath)) {
    try {
      const fileData = fs.readFileSync(configPath, 'utf8')
      const loadedConfig = JSON.parse(fileData)
      // Merge config, ensuring apps and websites keys are properly merged/overridden
      config = {
        ...config,
        ...loadedConfig,
        apps: { ...config.apps, ...loadedConfig.apps },
        websites: { ...config.websites, ...loadedConfig.websites }
      }
    } catch (err) {
      console.error('[ConfigStore] Error parsing config file, falling back to defaults:', err)
    }
  } else {
    saveStore()
  }
}

function saveStore() {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8')
  } catch (err) {
    console.error('[ConfigStore] Error writing config file:', err)
  }
}

module.exports = {
  init: () => {
    initStore()
    return config
  },
  get: (key) => {
    if (!configPath) initStore()
    return key ? config[key] : config
  },
  set: (key, value) => {
    if (!configPath) initStore()
    config[key] = value
    saveStore()
    return config
  },
  updateConfig: (newConfig) => {
    if (!configPath) initStore()
    
    // De-structure if updating sub-objects like apps/websites to prevent total loss
    if (newConfig.apps) {
      config.apps = newConfig.apps
    }
    if (newConfig.websites) {
      config.websites = newConfig.websites
    }
    
    // Copy other keys
    Object.keys(newConfig).forEach(key => {
      if (key !== 'apps' && key !== 'websites') {
        config[key] = newConfig[key]
      }
    })
    
    saveStore()
    return config
  }
}
