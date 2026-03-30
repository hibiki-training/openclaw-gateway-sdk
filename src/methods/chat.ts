// Chat methods: chat.send, chat.abort, chat.history

import { randomUUID } from 'node:crypto'
import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export interface ChatSendParams {
  sessionKey: string
  message: string
  thinking?: string
  deliver?: boolean
  attachments?: unknown[]
  timeoutMs?: number
  originatingChannel?: string
  originatingTo?: string
  originatingAccountId?: string
  originatingThreadId?: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string | ChatContent[]
}

export interface ChatContent {
  type: 'text' | 'image'
  text?: string
  source?: {
    type: 'base64'
    media_type: string
    data: string
  }
}

export interface ChatSendResult {
  status: 'accepted' | 'error'
  error?: string
}

export interface ChatHistoryParams {
  sessionKey?: string
  limit?: number
  offset?: number
}

export interface ChatHistoryResult {
  sessionKey: string
  sessionId: string
  messages: Array<{
    role: string
    content: string | ChatContent[]
    timestamp: number
  }>
  thinkingLevel: string
}

// === Chat Methods ===
export class ChatMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * Send a chat message
   */
  async send(params: ChatSendParams): Promise<ChatSendResult> {
    return this.client.request<ChatSendResult>('chat.send', {
      sessionKey: params.sessionKey,
      message: params.message,
      idempotencyKey: randomUUID(),
      thinking: params.thinking,
      deliver: params.deliver,
      attachments: params.attachments,
      timeoutMs: params.timeoutMs,
      originatingChannel: params.originatingChannel,
      originatingTo: params.originatingTo,
      originatingAccountId: params.originatingAccountId,
      originatingThreadId: params.originatingThreadId,
    }, {
      expectFinal: true,
    })
  }

  /**
   * Abort a chat session
   */
  async abort(sessionKey: string): Promise<void> {
    await this.client.request('chat.abort', { sessionKey })
  }

  /**
   * Get chat history
   */
  async history(params: ChatHistoryParams = {}): Promise<ChatHistoryResult> {
    return this.client.request<ChatHistoryResult>('chat.history', params)
  }
}
