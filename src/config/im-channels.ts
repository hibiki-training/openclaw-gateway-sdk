// IM channel configuration (Feishu, QQ Bot)

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import type { IMChannelsConfig, FeishuChannelConfig, QQBotChannelConfig } from '../types/channels.js'

const DEFAULT_CHANNELS_FILE = 'im-channels.json'

function resolveDefaultChannelsPath(): string {
  return path.join(os.homedir(), '.openclaw', DEFAULT_CHANNELS_FILE)
}

function ensureDir(filePath: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
}

/**
 * Load IM channels config from file
 */
export async function loadIMChannelsConfig(configPath?: string): Promise<IMChannelsConfig> {
  const filePath = configPath ?? resolveDefaultChannelsPath()

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8')
      return JSON.parse(raw) as IMChannelsConfig
    }
  } catch {
    // Return empty config if file doesn't exist or is invalid
  }

  return {}
}

/**
 * Save IM channels config to file
 */
export async function saveIMChannelsConfig(
  config: IMChannelsConfig,
  configPath?: string
): Promise<void> {
  const filePath = configPath ?? resolveDefaultChannelsPath()
  ensureDir(filePath)
  fs.writeFileSync(filePath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
}

/**
 * Configure Feishu channel
 */
export async function configureFeishu(
  config: FeishuChannelConfig,
  configPath?: string
): Promise<void> {
  const existing = await loadIMChannelsConfig(configPath)
  await saveIMChannelsConfig(
    { ...existing, feishu: config },
    configPath
  )
}

/**
 * Configure QQ Bot channel
 */
export async function configureQQBot(
  config: QQBotChannelConfig,
  configPath?: string
): Promise<void> {
  const existing = await loadIMChannelsConfig(configPath)
  await saveIMChannelsConfig(
    { ...existing, qqBot: config },
    configPath
  )
}

/**
 * Disable Feishu channel
 */
export async function disableFeishu(configPath?: string): Promise<void> {
  const existing = await loadIMChannelsConfig(configPath)
  if (existing.feishu) {
    existing.feishu.enabled = false
    await saveIMChannelsConfig(existing, configPath)
  }
}

/**
 * Disable QQ Bot channel
 */
export async function disableQQBot(configPath?: string): Promise<void> {
  const existing = await loadIMChannelsConfig(configPath)
  if (existing.qqBot) {
    existing.qqBot.enabled = false
    await saveIMChannelsConfig(existing, configPath)
  }
}

// Re-export types
export type { FeishuChannelConfig, QQBotChannelConfig, IMChannelsConfig } from '../types/channels.js'
