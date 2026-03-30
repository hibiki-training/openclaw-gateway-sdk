import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {
  loadIMChannelsConfig,
  saveIMChannelsConfig,
  configureFeishu,
  configureQQBot,
  disableFeishu,
  disableQQBot,
} from './im-channels.js'

describe('im-channels', () => {
  let tempDir: string
  let configPath: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'im-channels-test-'))
    configPath = path.join(tempDir, 'im-channels.json')
  })

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  describe('loadIMChannelsConfig', () => {
    it('should return empty config if file does not exist', async () => {
      const config = await loadIMChannelsConfig(configPath)
      expect(config).toEqual({})
    })

    it('should load existing config', async () => {
      const existing = { feishu: { appId: 'a', appSecret: 's', enabled: true } }
      fs.writeFileSync(configPath, JSON.stringify(existing))

      const config = await loadIMChannelsConfig(configPath)
      expect(config).toEqual(existing)
    })

    it('should return empty config for invalid JSON', async () => {
      fs.writeFileSync(configPath, 'invalid')

      const config = await loadIMChannelsConfig(configPath)
      expect(config).toEqual({})
    })
  })

  describe('saveIMChannelsConfig', () => {
    it('should save config to file', async () => {
      const config = { qqBot: { botId: 'b', token: 't', enabled: true } }
      await saveIMChannelsConfig(config, configPath)

      const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'))
      expect(saved).toEqual(config)
    })

    it('should set file permissions to 0600', async () => {
      await saveIMChannelsConfig({}, configPath)

      const stats = fs.statSync(configPath)
      expect(stats.mode & 0o777).toBe(0o600)
    })
  })

  describe('configureFeishu', () => {
    it('should save feishu config', async () => {
      await configureFeishu({ appId: 'app1', appSecret: 'secret1', enabled: true }, configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.feishu).toEqual({ appId: 'app1', appSecret: 'secret1', enabled: true })
    })

    it('should preserve qqBot config', async () => {
      await configureQQBot({ botId: 'b', token: 't', enabled: true }, configPath)
      await configureFeishu({ appId: 'a', appSecret: 's', enabled: true }, configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.feishu).toBeDefined()
      expect(config.qqBot).toBeDefined()
    })
  })

  describe('configureQQBot', () => {
    it('should save qqBot config', async () => {
      await configureQQBot({ botId: 'b1', token: 't1', enabled: true }, configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.qqBot).toEqual({ botId: 'b1', token: 't1', enabled: true })
    })
  })

  describe('disableFeishu', () => {
    it('should set feishu.enabled to false', async () => {
      await configureFeishu({ appId: 'a', appSecret: 's', enabled: true }, configPath)
      await disableFeishu(configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.feishu?.enabled).toBe(false)
    })

    it('should do nothing if feishu not configured', async () => {
      await disableFeishu(configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.feishu).toBeUndefined()
    })
  })

  describe('disableQQBot', () => {
    it('should set qqBot.enabled to false', async () => {
      await configureQQBot({ botId: 'b', token: 't', enabled: true }, configPath)
      await disableQQBot(configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.qqBot?.enabled).toBe(false)
    })

    it('should do nothing if qqBot not configured', async () => {
      await disableQQBot(configPath)

      const config = await loadIMChannelsConfig(configPath)
      expect(config.qqBot).toBeUndefined()
    })
  })
})
