import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ChatMethods } from './chat.js'

describe('ChatMethods', () => {
  let methods: ChatMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new ChatMethods(mockClient as any)
  })

  describe('send', () => {
    it('should call client.request with chat.send and auto-generate idempotencyKey', async () => {
      const result = { status: 'accepted' }
      mockClient.request.mockResolvedValue(result)

      const res = await methods.send({
        sessionKey: 'sess-1',
        message: 'Hello',
      })

      expect(mockClient.request).toHaveBeenCalledWith(
        'chat.send',
        expect.objectContaining({
          sessionKey: 'sess-1',
          message: 'Hello',
          idempotencyKey: expect.any(String),
        }),
        { expectFinal: true }
      )
      expect(res).toEqual(result)
    })

    it('should pass optional params', async () => {
      mockClient.request.mockResolvedValue({ status: 'accepted' })

      await methods.send({
        sessionKey: 's',
        message: 'm',
        thinking: 'enabled',
        deliver: true,
        attachments: [{ type: 'image' }],
        timeoutMs: 5000,
        originatingChannel: 'telegram',
        originatingTo: 'user1',
        originatingAccountId: 'acc1',
        originatingThreadId: 'thread1',
      })

      expect(mockClient.request).toHaveBeenCalledWith(
        'chat.send',
        expect.objectContaining({
          thinking: 'enabled',
          deliver: true,
          attachments: [{ type: 'image' }],
          timeoutMs: 5000,
          originatingChannel: 'telegram',
          originatingTo: 'user1',
          originatingAccountId: 'acc1',
          originatingThreadId: 'thread1',
        }),
        { expectFinal: true }
      )
    })
  })

  describe('abort', () => {
    it('should call client.request with sessionKey', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.abort('sess-1')

      expect(mockClient.request).toHaveBeenCalledWith('chat.abort', { sessionKey: 'sess-1' })
    })
  })

  describe('history', () => {
    it('should call client.request with empty params', async () => {
      const historyResult = { messages: [], total: 0, hasMore: false }
      mockClient.request.mockResolvedValue(historyResult)

      const res = await methods.history()

      expect(mockClient.request).toHaveBeenCalledWith('chat.history', {})
      expect(res).toEqual(historyResult)
    })

    it('should pass params to client.request', async () => {
      const historyResult = { messages: [], total: 0, hasMore: false }
      mockClient.request.mockResolvedValue(historyResult)

      await methods.history({ sessionKey: 's', limit: 10, offset: 5 })

      expect(mockClient.request).toHaveBeenCalledWith('chat.history', {
        sessionKey: 's',
        limit: 10,
        offset: 5,
      })
    })
  })
})
