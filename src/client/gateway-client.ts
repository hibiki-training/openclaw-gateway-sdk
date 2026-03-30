// Gateway WebSocket Client - based on openclaw/src/gateway/client.ts

import { randomUUID } from 'node:crypto'
import WebSocket from 'ws'
import {
  buildDeviceAuthPayload,
  loadOrCreateDeviceIdentity,
  publicKeyRawBase64UrlFromPem,
  signDevicePayload,
  type DeviceIdentity,
} from './auth.js'
import type {
  GatewayClientOptions,
  HelloOk,
  RequestOptions,
  GatewayEvent,
  ChatEventPayload,
  TickEventPayload,
  ShutdownEventPayload,
  ConnectParams,
} from '../types/gateway.js'
import { isResponseFrame, isEventFrame, type ResponseFrame, type EventFrame } from '../types/protocol.js'
import { GatewayClientError } from '../types/gateway.js'
import { ChatMethods } from '../methods/chat.js'
import { SessionsMethods } from '../methods/sessions.js'
import { SkillsMethods } from '../methods/skills.js'
import { CronMethods } from '../methods/cron.js'
import { ConfigMethods } from '../methods/config.js'
import { ChannelsMethods } from '../methods/channels.js'

// === Constants ===
const PROTOCOL_VERSION = 3
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000
const RECONNECT_BASE_DELAY_MS = 1_000
const MAX_RECONNECT_DELAY_MS = 30_000

// === Internal Types ===
interface PendingRequest {
  resolve: (value: unknown) => void
  reject: (err: unknown) => void
  expectFinal: boolean
  timeout: NodeJS.Timeout | null
}

// === Gateway Client ===
export class GatewayClient {
  private ws: WebSocket | null = null
  private opts: GatewayClientOptions
  private deviceIdentity: DeviceIdentity | null = null
  private pending = new Map<string, PendingRequest>()
  private closed = false
  private connectNonce: string | null = null
  private connectSent = false
  private connectTimer: NodeJS.Timeout | null = null
  private backoffMs = RECONNECT_BASE_DELAY_MS
  private lastSeq: number | null = null
  private tickIntervalMs = 30_000
  private lastTick: number | null = null
  private tickTimer: NodeJS.Timeout | null = null
  private readonly requestTimeoutMs: number

  // RPC method groups
  readonly chat: ChatMethods
  readonly sessions: SessionsMethods
  readonly skills: SkillsMethods
  readonly cron: CronMethods
  readonly config: ConfigMethods
  readonly channels: ChannelsMethods

  constructor(opts: GatewayClientOptions = {}) {
    this.opts = opts
    this.requestTimeoutMs = opts.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS

    // Initialize method groups
    this.chat = new ChatMethods(this)
    this.sessions = new SessionsMethods(this)
    this.skills = new SkillsMethods(this)
    this.cron = new CronMethods(this)
    this.config = new ConfigMethods(this)
    this.channels = new ChannelsMethods(this)

    // Load device identity if path provided
    if (opts.identityPath) {
      try {
        this.deviceIdentity = loadOrCreateDeviceIdentity(opts.identityPath)
      } catch (err) {
        this.opts.onError?.(err instanceof Error ? err : new Error(String(err)))
      }
    }
  }

  // === Connection Management ===

  start(): void {
    if (this.closed) {
      return
    }

    const url = this.opts.url ?? 'ws://127.0.0.1:18789'
    this.ws = new WebSocket(url, { maxPayload: 25 * 1024 * 1024 })

    this.ws.on('open', () => {
      this.beginPreauthHandshake()
    })

    this.ws.on('message', (data) => {
      this.handleMessage(data.toString())
    })

    this.ws.on('close', (code, reason) => {
      const reasonText = reason.toString()
      if (this.ws === this.ws) {
        this.ws = null
      }
      this.flushPendingErrors(new Error(`gateway closed (${code}): ${reasonText}`))
      this.scheduleReconnect()
      this.opts.onDisconnected?.(reasonText)
    })

    this.ws.on('error', (err) => {
      if (!this.connectSent) {
        this.opts.onError?.(err)
      }
    })
  }

  stop(): void {
    this.closed = true
    if (this.tickTimer) {
      clearInterval(this.tickTimer)
      this.tickTimer = null
    }
    this.clearConnectTimer()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.flushPendingErrors(new Error('gateway client stopped'))
  }

  isReady(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN && this.connectSent
  }

  // === Request API ===

  async request<T = unknown>(
    method: string,
    params?: unknown,
    opts?: RequestOptions
  ): Promise<T> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('gateway not connected')
    }

    const id = randomUUID()
    const frame = { type: 'req' as const, id, method, params }

    const expectFinal = opts?.expectFinal === true
    const timeoutMs = opts?.timeoutMs ?? (expectFinal ? null : this.requestTimeoutMs)

    return new Promise<T>((resolve, reject) => {
      const timeout =
        timeoutMs === null
          ? null
          : setTimeout(() => {
              this.pending.delete(id)
              reject(new Error(`gateway request timeout for ${method}`))
            }, timeoutMs)

      this.pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
        expectFinal,
        timeout,
      })

      this.ws!.send(JSON.stringify(frame))
    })
  }

  // === Internal Methods ===

  private beginPreauthHandshake(): void {
    this.connectNonce = null
    this.connectSent = false
    this.armConnectTimer()
  }

  private armConnectTimer(): void {
    this.clearConnectTimer()
    const timeoutMs = this.opts.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS
    this.connectTimer = setTimeout(() => {
      if (this.connectSent || this.ws?.readyState !== WebSocket.OPEN) {
        return
      }
      this.opts.onError?.(new Error('gateway connect challenge timeout'))
      this.ws?.close(1008, 'connect challenge timeout')
    }, timeoutMs)
  }

  private clearConnectTimer(): void {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer)
      this.connectTimer = null
    }
  }

  private sendConnect(): void {
    if (this.connectSent) {
      return
    }

    const nonce = this.connectNonce?.trim() ?? ''
    if (!nonce) {
      this.opts.onError?.(new Error('gateway connect challenge missing nonce'))
      this.ws?.close(1008, 'connect challenge missing nonce')
      return
    }

    this.connectSent = true
    this.clearConnectTimer()

    const role = 'operator'
    const scopes = ['operator.admin']
    const platform = process.platform
    const signedAtMs = Date.now()

    // Build auth
    const auth = this.opts.token || this.opts.password
      ? {
          token: this.opts.token,
          password: this.opts.password,
        }
      : undefined

    // Build device auth if identity available
    const device = (() => {
      if (!this.deviceIdentity) {
        return undefined
      }
      const payload = buildDeviceAuthPayload({
        deviceId: this.deviceIdentity.deviceId,
        clientId: this.opts.clientId ?? 'gateway-client',
        clientMode: this.opts.clientMode ?? 'node',
        role,
        scopes,
        signedAtMs,
        token: this.opts.token ?? null,
        nonce,
        platform,
        deviceFamily: this.opts.deviceFamily,
      })
      const signature = signDevicePayload(this.deviceIdentity.privateKeyPem, payload)
      return {
        id: this.deviceIdentity.deviceId,
        publicKey: publicKeyRawBase64UrlFromPem(this.deviceIdentity.publicKeyPem),
        signature,
        signedAt: signedAtMs,
        nonce,
      }
    })()

    const params: ConnectParams = {
      minProtocol: PROTOCOL_VERSION,
      maxProtocol: PROTOCOL_VERSION,
      client: {
        id: this.opts.clientId ?? 'gateway-client',
        displayName: this.opts.clientDisplayName,
        version: this.opts.clientVersion ?? '1.0.0',
        platform,
        deviceFamily: this.opts.deviceFamily,
        mode: this.opts.clientMode ?? 'node',
      },
      caps: [],
      role,
      scopes,
      device,
      auth,
    }

    this.request<HelloOk>('connect', params)
      .then((helloOk) => {
        this.backoffMs = RECONNECT_BASE_DELAY_MS
        this.tickIntervalMs = helloOk.policy?.tickIntervalMs ?? 30_000
        this.lastTick = Date.now()
        this.startTickWatch()
        this.opts.onReady?.(helloOk)
        this.opts.onConnected?.()
      })
      .catch((err) => {
        this.opts.onError?.(err instanceof Error ? err : new Error(String(err)))
        this.ws?.close(1008, 'connect failed')
      })
  }

  private handleMessage(raw: string): void {
    try {
      const parsed = JSON.parse(raw)

      if (isEventFrame(parsed)) {
        this.lastTick = Date.now()
        this.handleEvent(parsed)
        return
      }

      if (isResponseFrame(parsed)) {
        this.lastTick = Date.now()
        this.handleResponse(parsed)
        return
      }
    } catch (err) {
      // Ignore parse errors
    }
  }

  private handleEvent(evt: EventFrame): void {
    // Handle connect challenge
    if (evt.event === 'connect.challenge') {
      const payload = evt.payload as { nonce?: unknown } | undefined
      const nonce = payload && typeof payload.nonce === 'string' ? payload.nonce : null
      if (!nonce || nonce.trim().length === 0) {
        this.opts.onError?.(new Error('gateway connect challenge missing nonce'))
        this.ws?.close(1008, 'connect challenge missing nonce')
        return
      }
      this.connectNonce = nonce.trim()
      this.sendConnect()
      return
    }

    // Track sequence
    const seq = typeof evt.seq === 'number' ? evt.seq : null
    if (seq !== null) {
      this.lastSeq = seq
    }

    // Handle tick
    if (evt.event === 'tick') {
      this.opts.onTick?.(evt.payload as TickEventPayload)
    }

    // Handle shutdown
    if (evt.event === 'shutdown') {
      this.opts.onShutdown?.(evt.payload as ShutdownEventPayload)
    }

    // Handle chat events
    if (evt.event === 'chat.event') {
      this.opts.onChatEvent?.(evt.payload as ChatEventPayload)
    }

    // General event callback
    this.opts.onEvent?.({
      event: evt.event,
      payload: evt.payload,
      seq: evt.seq,
      stateVersion: evt.stateVersion,
    })
  }

  private handleResponse(res: ResponseFrame): void {
    const pending = this.pending.get(res.id)
    if (!pending) {
      return
    }

    // If ack with status accepted, keep waiting for final
    const payload = res.payload as { status?: unknown } | undefined
    const status = payload?.status
    if (pending.expectFinal && status === 'accepted') {
      return
    }

    this.pending.delete(res.id)
    if (pending.timeout) {
      clearTimeout(pending.timeout)
    }

    if (res.ok) {
      pending.resolve(res.payload)
    } else {
      pending.reject(
        new GatewayClientError({
          code: res.error?.code,
          message: res.error?.message ?? 'unknown error',
          details: res.error?.details,
        })
      )
    }
  }

  private scheduleReconnect(): void {
    if (this.closed) {
      return
    }
    if (this.tickTimer) {
      clearInterval(this.tickTimer)
      this.tickTimer = null
    }
    const delay = this.backoffMs
    this.backoffMs = Math.min(this.backoffMs * 2, MAX_RECONNECT_DELAY_MS)
    setTimeout(() => this.start(), delay).unref()
  }

  private flushPendingErrors(err: Error): void {
    for (const [, p] of this.pending) {
      if (p.timeout) {
        clearTimeout(p.timeout)
      }
      p.reject(err)
    }
    this.pending.clear()
  }

  private startTickWatch(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer)
    }
    const interval = this.tickIntervalMs
    this.tickTimer = setInterval(() => {
      if (this.closed) {
        return
      }
      if (!this.lastTick) {
        return
      }
      const gap = Date.now() - this.lastTick
      if (gap > this.tickIntervalMs * 2) {
        this.ws?.close(4000, 'tick timeout')
      }
    }, interval)
  }
}
