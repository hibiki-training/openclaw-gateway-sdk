// Config file management - pure file operations

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import type { SDKConfig, GatewayConfig, ChannelsConfig } from '../types/config.js'

export interface ConfigManagerOptions {
  configPath?: string
}

const DEFAULT_CONFIG_DIR = '.openclaw'
const DEFAULT_CONFIG_FILE = 'config.json'

function resolveDefaultConfigPath(): string {
  return path.join(os.homedir(), DEFAULT_CONFIG_DIR, DEFAULT_CONFIG_FILE)
}

function ensureDir(filePath: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
}

export class ConfigManager {
  private configPath: string
  private config: SDKConfig | null = null

  constructor(options: ConfigManagerOptions = {}) {
    this.configPath = options.configPath ?? resolveDefaultConfigPath()
  }

  /**
   * Load the entire config
   */
  async loadAll(): Promise<SDKConfig> {
    if (this.config) {
      return this.config
    }

    try {
      if (fs.existsSync(this.configPath)) {
        const raw = fs.readFileSync(this.configPath, 'utf8')
        this.config = JSON.parse(raw) as SDKConfig
        return this.config
      }
    } catch {
      // Return default config if file doesn't exist or is invalid
    }

    this.config = {
      gateway: {
        url: 'ws://127.0.0.1:18789',
      },
    }
    return this.config
  }

  /**
   * Load a specific config value
   */
  async load<T = unknown>(key: string): Promise<T | undefined> {
    const config = await this.loadAll()
    const parts = key.split('.')
    let value: unknown = config

    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = (value as Record<string, unknown>)[part]
      } else {
        return undefined
      }
    }

    return value as T
  }

  /**
   * Save a specific config value
   */
  async save<T>(key: string, value: T): Promise<void> {
    const config = await this.loadAll()
    const parts = key.split('.')
    let target: Record<string, unknown> = config as Record<string, unknown>

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]
      if (!(part in target) || typeof target[part] !== 'object') {
        target[part] = {}
      }
      target = target[part] as Record<string, unknown>
    }

    target[parts[parts.length - 1]] = value
    await this.saveAll(config)
  }

  /**
   * Save the entire config
   */
  async saveAll(config: SDKConfig): Promise<void> {
    ensureDir(this.configPath)
    fs.writeFileSync(this.configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
    this.config = config
  }

  /**
   * Get gateway config
   */
  async getGatewayConfig(): Promise<GatewayConfig> {
    const config = await this.loadAll()
    return config.gateway ?? { url: 'ws://127.0.0.1:18789' }
  }

  /**
   * Set gateway config
   */
  async setGatewayConfig(gateway: Partial<GatewayConfig>): Promise<void> {
    const config = await this.loadAll()
    const existing = config.gateway ?? { url: 'ws://127.0.0.1:18789' }
    config.gateway = {
      url: gateway.url ?? existing.url,
      token: gateway.token ?? existing.token,
      password: gateway.password ?? existing.password,
    }
    await this.saveAll(config)
  }

  /**
   * Get channels config
   */
  async getChannelsConfig(): Promise<ChannelsConfig | undefined> {
    const config = await this.loadAll()
    return config.channels
  }

  /**
   * Set channels config
   */
  async setChannelsConfig(channels: ChannelsConfig): Promise<void> {
    const config = await this.loadAll()
    config.channels = channels
    await this.saveAll(config)
  }

  /**
   * Get config file path
   */
  getConfigPath(): string {
    return this.configPath
  }
}
