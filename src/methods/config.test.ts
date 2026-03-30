import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ConfigMethods } from './config.js'

describe('ConfigMethods', () => {
  let methods: ConfigMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new ConfigMethods(mockClient as any)
  })

  describe('get', () => {
    it('should call client.request and return raw string', async () => {
      const rawConfig = 'model:\n  default: claude\n'
      mockClient.request.mockResolvedValue({ raw: rawConfig })

      const result = await methods.get()

      expect(mockClient.request).toHaveBeenCalledWith('config.get')
      expect(result).toBe(rawConfig)
    })
  })

  describe('set', () => {
    it('should call client.request with raw and baseHash', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.set('raw-config', 'hash123')

      expect(mockClient.request).toHaveBeenCalledWith('config.set', {
        raw: 'raw-config',
        baseHash: 'hash123',
      })
    })

    it('should work without baseHash', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.set('raw-config')

      expect(mockClient.request).toHaveBeenCalledWith('config.set', {
        raw: 'raw-config',
        baseHash: undefined,
      })
    })
  })

  describe('apply', () => {
    it('should call client.request with raw and opts', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.apply('new-config', { baseHash: 'h1', sessionKey: 's1', note: 'test' })

      expect(mockClient.request).toHaveBeenCalledWith('config.apply', {
        raw: 'new-config',
        baseHash: 'h1',
        sessionKey: 's1',
        note: 'test',
      })
    })

    it('should work without opts', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.apply('config')

      expect(mockClient.request).toHaveBeenCalledWith('config.apply', { raw: 'config' })
    })
  })

  describe('patch', () => {
    it('should call client.request with raw and opts', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.patch('key: value\n', { baseHash: 'h1' })

      expect(mockClient.request).toHaveBeenCalledWith('config.patch', {
        raw: 'key: value\n',
        baseHash: 'h1',
      })
    })
  })

  describe('schema', () => {
    it('should call client.request and return schema response', async () => {
      const schemaResult = {
        schema: {},
        uiHints: {},
        version: '1.0',
        generatedAt: '2026-01-01',
      }
      mockClient.request.mockResolvedValue(schemaResult)

      const result = await methods.schema()

      expect(mockClient.request).toHaveBeenCalledWith('config.schema')
      expect(result).toEqual(schemaResult)
    })
  })

  describe('schemaLookup', () => {
    it('should call client.request with path', async () => {
      const lookupResult = {
        path: 'model',
        schema: {},
        children: [{ key: 'default', path: 'model.default', type: 'string', required: false, hasChildren: false }],
      }
      mockClient.request.mockResolvedValue(lookupResult)

      const result = await methods.schemaLookup('model')

      expect(mockClient.request).toHaveBeenCalledWith('config.schema.lookup', { path: 'model' })
      expect(result).toEqual(lookupResult)
    })
  })
})
