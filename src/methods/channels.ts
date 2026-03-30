// Channels methods: channels.status, channels.logout

import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export interface ChannelAccountSnapshot {
  accountId: string
  name?: string
  enabled?: boolean
  configured?: boolean
  linked?: boolean
  running?: boolean
  connected?: boolean
  lastError?: string
  lastConnectedAt?: number
  lastInboundAt?: number
  lastOutboundAt?: number
  activeRuns?: number
}

export interface ChannelsStatusResult {
  ts: number
  channelOrder: string[]
  channelLabels: Record<string, string>
  channels: Record<string, unknown>
  channelAccounts: Record<string, ChannelAccountSnapshot[]>
  channelDefaultAccountId: Record<string, string>
}

// === Channels Methods ===
export class ChannelsMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * Get status of all channels
   */
  async status(opts?: {
    probe?: boolean
    timeoutMs?: number
  }): Promise<ChannelsStatusResult> {
    return this.client.request<ChannelsStatusResult>('channels.status', opts)
  }

  /**
   * Logout from a channel
   */
  async logout(channel: string, accountId?: string): Promise<void> {
    await this.client.request('channels.logout', { channel, accountId })
  }
}
