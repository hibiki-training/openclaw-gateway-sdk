// Sessions methods: sessions.list, sessions.create, sessions.send, etc.

import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export interface SessionInfo {
  key: string
  kind?: string
  label?: string
  displayName?: string
  chatType?: string
  origin?: {
    provider?: string
    surface?: string
    chatType?: string
    label?: string
    from?: string
    to?: string
  }
  updatedAt?: number
  sessionId?: string
  systemSent?: boolean
  abortedLastRun?: boolean
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  totalTokensFresh?: boolean
  estimatedCostUsd?: number
  status?: string
  startedAt?: number
  endedAt?: number
  runtimeMs?: number
  modelProvider?: string
  model?: string
  contextTokens?: number
  deliveryContext?: {
    channel?: string
    to?: string
  }
  lastChannel?: string
  lastTo?: string
}

export interface SessionsListParams {
  limit?: number
  activeMinutes?: number
  includeGlobal?: boolean
  includeUnknown?: boolean
  includeDerivedTitles?: boolean
  includeLastMessage?: boolean
  label?: string
  spawnedBy?: string
  agentId?: string
  search?: string
}

export interface SessionsListResult {
  ts: number
  count: number
  defaults: {
    modelProvider: string
    model: string
    contextTokens: number
  }
  sessions: SessionInfo[]
}

export interface SessionCreateParams {
  key?: string
  agentId?: string
  label?: string
  model?: string
  parentSessionKey?: string
  task?: string
  message?: string
}

export interface SessionSendParams {
  key: string
  message: string
  thinking?: string
  attachments?: unknown[]
  timeoutMs?: number
  idempotencyKey?: string
}

export interface SessionPatchParams {
  key: string
  label?: string | null
  thinkingLevel?: string | null
  fastMode?: boolean | null
  model?: string | null
  verboseLevel?: string | null
  reasoningLevel?: string | null
}

// === Sessions Methods ===
export class SessionsMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * List sessions
   */
  async list(params: SessionsListParams = {}): Promise<SessionsListResult> {
    return this.client.request<SessionsListResult>('sessions.list', params)
  }

  /**
   * Create a new session
   */
  async create(params: SessionCreateParams = {}): Promise<SessionInfo> {
    return this.client.request<SessionInfo>('sessions.create', params)
  }

  /**
   * Send a message to a session
   */
  async send(params: SessionSendParams): Promise<void> {
    await this.client.request('sessions.send', params, { expectFinal: true })
  }

  /**
   * Abort a session
   */
  async abort(key: string): Promise<void> {
    await this.client.request('sessions.abort', { key })
  }

  /**
   * Delete a session
   */
  async delete(key: string): Promise<void> {
    await this.client.request('sessions.delete', { key })
  }

  /**
   * Reset a session
   */
  async reset(key: string, reason?: 'new' | 'reset'): Promise<void> {
    await this.client.request('sessions.reset', { key, reason })
  }

  /**
   * Compact a session
   */
  async compact(key: string, maxLines?: number): Promise<void> {
    await this.client.request('sessions.compact', { key, maxLines })
  }

  /**
   * Preview sessions
   */
  async preview(keys: string[], maxChars?: number): Promise<SessionInfo[]> {
    const result = await this.client.request<{ sessions: SessionInfo[] }>('sessions.preview', {
      keys,
      maxChars,
    })
    return result.sessions ?? []
  }

  /**
   * Patch a session
   */
  async patch(params: SessionPatchParams): Promise<void> {
    await this.client.request('sessions.patch', params)
  }
}
