import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { ConfigManager } from './manager.js'
import type { SDKConfig, GatewayConfig, ChannelsConfig } from '../types/config.js'

describe('ConfigManager', () => {
  let tempDir: string
  let configPath: string
  let manager: ConfigManager

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-test-'))
    configPath = path.join(tempDir, 'config.json')
    manager = new ConfigManager({ configPath })
  })

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  describe('loadAll', () => {
    it('should return default config if file does not exist', async () => {
      const config = await manager.loadAll()

      expect(config).toEqual({
        gateway: { url: 'ws://127.0.0.1:18789' },
      })
    })

    it('should load existing config file', async () => {
      const existingConfig: SDKConfig = {
        gateway: { url: 'ws://example.com:8080', token: 'test-token' },
      }
      fs.writeFileSync(configPath, JSON.stringify(existingConfig))

      const config = await manager.loadAll()

      expect(config).toEqual(existingConfig)
    })

    it('should return cached config on subsequent calls', async () => {
      const config1 = await manager.loadAll()
      const config2 = await manager.loadAll()

      expect(config1).toBe(config2)
    })

    it('should return default config for invalid JSON', async () => {
      fs.writeFileSync(configPath, 'invalid json')

      const config = await manager.loadAll()

      expect(config).toEqual({
        gateway: { url: 'ws://127.0.0.1:18789' },
      })
    })
  })

  describe('load', () => {
    it('should load top-level key', async () => {
      await manager.saveAll({ gateway: { url: 'ws://test.com', token: 'abc' } })

      const gateway = await manager.load<GatewayConfig>('gateway')

      expect(gateway).toEqual({ url: 'ws://test.com', token: 'abc' })
    })

    it('should load nested key', async () => {
      await manager.saveAll({
        gateway: { url: 'ws://test.com' },
        channels: { feishu: { appId: 'app123', appSecret: 's', enabled: true } },
      })

      const url = await manager.load<string>('gateway.url')
      const appId = await manager.load<string>('channels.feishu.appId')

      expect(url).toBe('ws://test.com')
      expect(appId).toBe('app123')
    })

    it('should return undefined for non-existent key', async () => {
      const value = await manager.load<string>('nonexistent')
      expect(value).toBeUndefined()
    })
  })

  describe('save', () => {
    it('should save top-level key', async () => {
      await manager.save('gateway', { url: 'ws://test.com', token: 'abc' })

      const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'))
      expect(saved.gateway).toEqual({ url: 'ws://test.com', token: 'abc' })
    })

    it('should save nested key', async () => {
      await manager.save('gateway.url', 'ws://custom.com')

      const url = await manager.load<string>('gateway.url')
      expect(url).toBe('ws://custom.com')
    })

    it('should create nested objects as needed', async () => {
      await manager.save('a.b.c.d', 'deep-value')

      const value = await manager.load<string>('a.b.c.d')
      expect(value).toBe('deep-value')
    })
  })

  describe('saveAll', () => {
    it('should save config to file', async () => {
      const config: SDKConfig = {
        gateway: { url: 'ws://example.com:8080', token: 'my-token' },
      }

      await manager.saveAll(config)

      expect(fs.existsSync(configPath)).toBe(true)
      const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'))
      expect(saved).toEqual(config)
    })

    it('should set file permissions to 0600', async () => {
      await manager.saveAll({ gateway: { url: 'ws://test.com' } })

      const stats = fs.statSync(configPath)
      expect(stats.mode & 0o777).toBe(0o600)
    })
  })

  describe('getGatewayConfig', () => {
    it('should return default gateway config if not set', async () => {
      const gateway = await manager.getGatewayConfig()
      expect(gateway).toEqual({ url: 'ws://127.0.0.1:18789' })
    })

    it('should return saved gateway config', async () => {
      await manager.saveAll({ gateway: { url: 'ws://custom.com', token: 'token123' } })

      const gateway = await manager.getGatewayConfig()
      expect(gateway).toEqual({ url: 'ws://custom.com', token: 'token123' })
    })
  })

  describe('setGatewayConfig', () => {
    it('should merge with existing config', async () => {
      await manager.setGatewayConfig({ url: 'ws://test.com', token: 'abc' })
      await manager.setGatewayConfig({ password: 'secret' })

      const gateway = await manager.getGatewayConfig()
      expect(gateway).toEqual({
        url: 'ws://test.com',
        token: 'abc',
        password: 'secret',
      })
    })
  })

  describe('getChannelsConfig', () => {
    it('should return undefined if not set', async () => {
      const channels = await manager.getChannelsConfig()
      expect(channels).toBeUndefined()
    })

    it('should return saved channels config', async () => {
      const channelsConfig: ChannelsConfig = {
        feishu: { appId: 'app-id', appSecret: 'secret', enabled: true },
      }
      await manager.setChannelsConfig(channelsConfig)

      const channels = await manager.getChannelsConfig()
      expect(channels).toEqual(channelsConfig)
    })
  })

  describe('getConfigPath', () => {
    it('should return configured path', () => {
      expect(manager.getConfigPath()).toBe(configPath)
    })

    it('should return default path if not configured', () => {
      const defaultManager = new ConfigManager()
      const expectedPath = path.join(os.homedir(), '.openclaw', 'config.json')
      expect(defaultManager.getConfigPath()).toBe(expectedPath)
    })
  })
})
