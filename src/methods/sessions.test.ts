import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SessionsMethods } from './sessions.js'

describe('SessionsMethods', () => {
  let methods: SessionsMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new SessionsMethods(mockClient as any)
  })

  describe('list', () => {
    it('should call client.request with sessions.list', async () => {
      const result = { sessions: [{ key: 's1' }], total: 1 }
      mockClient.request.mockResolvedValue(result)

      const res = await methods.list()

      expect(mockClient.request).toHaveBeenCalledWith('sessions.list', {})
      expect(res).toEqual(result)
    })

    it('should pass params', async () => {
      mockClient.request.mockResolvedValue({ sessions: [], total: 0 })

      await methods.list({ limit: 5, agentId: 'main', search: 'test' })

      expect(mockClient.request).toHaveBeenCalledWith('sessions.list', {
        limit: 5,
        agentId: 'main',
        search: 'test',
      })
    })
  })

  describe('create', () => {
    it('should call client.request with sessions.create', async () => {
      const session = { key: 's-new' }
      mockClient.request.mockResolvedValue(session)

      const res = await methods.create({ task: 'hello' })

      expect(mockClient.request).toHaveBeenCalledWith('sessions.create', { task: 'hello' })
      expect(res).toEqual(session)
    })

    it('should work with empty params', async () => {
      mockClient.request.mockResolvedValue({ key: 's1' })

      await methods.create()

      expect(mockClient.request).toHaveBeenCalledWith('sessions.create', {})
    })
  })

  describe('send', () => {
    it('should call client.request with expectFinal', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.send({ key: 's1', message: 'hi' })

      expect(mockClient.request).toHaveBeenCalledWith(
        'sessions.send',
        { key: 's1', message: 'hi' },
        { expectFinal: true }
      )
    })
  })

  describe('abort', () => {
    it('should call client.request with key', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.abort('s1')

      expect(mockClient.request).toHaveBeenCalledWith('sessions.abort', { key: 's1' })
    })
  })

  describe('delete', () => {
    it('should call client.request with key', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.delete('s1')

      expect(mockClient.request).toHaveBeenCalledWith('sessions.delete', { key: 's1' })
    })
  })

  describe('reset', () => {
    it('should call client.request with key and reason', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.reset('s1', 'reset')

      expect(mockClient.request).toHaveBeenCalledWith('sessions.reset', { key: 's1', reason: 'reset' })
    })

    it('should work without reason', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.reset('s1')

      expect(mockClient.request).toHaveBeenCalledWith('sessions.reset', { key: 's1', reason: undefined })
    })
  })

  describe('compact', () => {
    it('should call client.request with key', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.compact('s1')

      expect(mockClient.request).toHaveBeenCalledWith('sessions.compact', { key: 's1', maxLines: undefined })
    })
  })

  describe('preview', () => {
    it('should call client.request and return sessions array', async () => {
      const sessions = [{ key: 's1' }]
      mockClient.request.mockResolvedValue({ sessions })

      const res = await methods.preview(['s1'])

      expect(mockClient.request).toHaveBeenCalledWith('sessions.preview', {
        keys: ['s1'],
        maxChars: undefined,
      })
      expect(res).toEqual(sessions)
    })

    it('should return empty array if no sessions', async () => {
      mockClient.request.mockResolvedValue({})

      const res = await methods.preview(['s1'])

      expect(res).toEqual([])
    })
  })

  describe('patch', () => {
    it('should call client.request with patch params', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.patch({ key: 's1', label: 'new-label', model: null })

      expect(mockClient.request).toHaveBeenCalledWith('sessions.patch', {
        key: 's1',
        label: 'new-label',
        model: null,
      })
    })
  })
})
