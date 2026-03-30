import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ChannelsMethods } from './channels.js'

describe('ChannelsMethods', () => {
  let methods: ChannelsMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new ChannelsMethods(mockClient as any)
  })

  describe('status', () => {
    it('should call client.request with channels.status', async () => {
      const statusResult = {
        ts: 1000,
        channelOrder: ['telegram'],
        channelLabels: { telegram: 'Telegram' },
        channels: {},
        channelAccounts: {
          telegram: [{ accountId: 'default', name: 'Bot', enabled: true, connected: true }],
        },
        channelDefaultAccountId: { telegram: 'default' },
      }
      mockClient.request.mockResolvedValue(statusResult)

      const result = await methods.status()

      expect(mockClient.request).toHaveBeenCalledWith('channels.status', undefined)
      expect(result).toEqual(statusResult)
    })

    it('should pass opts', async () => {
      mockClient.request.mockResolvedValue({
        ts: 0, channelOrder: [], channelLabels: {},
        channels: {}, channelAccounts: {}, channelDefaultAccountId: {},
      })

      await methods.status({ probe: true, timeoutMs: 5000 })

      expect(mockClient.request).toHaveBeenCalledWith('channels.status', {
        probe: true,
        timeoutMs: 5000,
      })
    })
  })

  describe('logout', () => {
    it('should call client.request with channel', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.logout('telegram')

      expect(mockClient.request).toHaveBeenCalledWith('channels.logout', {
        channel: 'telegram',
        accountId: undefined,
      })
    })

    it('should pass accountId', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.logout('telegram', 'acc1')

      expect(mockClient.request).toHaveBeenCalledWith('channels.logout', {
        channel: 'telegram',
        accountId: 'acc1',
      })
    })
  })
})
