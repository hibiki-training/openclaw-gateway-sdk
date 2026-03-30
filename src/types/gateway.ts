// Gateway RPC types - based on openclaw gateway protocol

// === Client Identity ===
export type GatewayClientMode = 'cli' | 'backend' | 'node' | 'probe'

export interface ClientInfo {
  id: string
  displayName?: string
  version: string
  platform: string
  deviceFamily?: string
  mode: GatewayClientMode
  instanceId?: string
}

// === Auth Types ===
export interface AuthParams {
  token?: string
  bootstrapToken?: string
  deviceToken?: string
  password?: string
}

export interface DeviceAuth {
  id: string
  publicKey: string
  signature: string
  signedAt: number
  nonce: string
}

// === Connect Params ===
export interface ConnectParams {
  minProtocol: number
  maxProtocol: number
  client: ClientInfo
  caps?: string[]
  commands?: string[]
  permissions?: Record<string, boolean>
  pathEnv?: string
  role?: string
  scopes?: string[]
  device?: DeviceAuth
  auth?: AuthParams
  locale?: string
  userAgent?: string
}

// === Hello OK Response ===
export interface HelloOk {
  type: 'hello-ok'
  protocol: number
  server: {
    version: string
    connId: string
  }
  features: {
    methods: string[]
    events: string[]
  }
  snapshot: {
    version: string
    state: unknown
  }
  canvasHostUrl?: string
  auth?: {
    deviceToken: string
    role: string
    scopes: string[]
    issuedAtMs?: number
  }
  policy: {
    maxPayload: number
    maxBufferedBytes: number
    tickIntervalMs: number
  }
}

// === Gateway Events ===
export interface GatewayEvent {
  event: string
  payload?: unknown
  seq?: number
  stateVersion?: string
}

export interface ChatEventPayload {
  sessionKey?: string
  sessionId: string
  type: 'content' | 'tool_use' | 'tool_result' | 'thinking' | 'complete' | 'error'
  content?: string
  toolName?: string
  toolInput?: unknown
  toolOutput?: unknown
  error?: string
}

export interface TickEventPayload {
  ts: number
}

export interface ShutdownEventPayload {
  reason: string
  restartExpectedMs?: number
}

// === Gateway Status ===
export interface GatewayStatus {
  connected: boolean
  ready: boolean
  serverVersion?: string
  clientId?: string
  connId?: string
}

// === Gateway Client Options ===
export interface GatewayClientOptions {
  url?: string
  token?: string
  password?: string

  // Client identity
  clientId?: string
  clientMode?: GatewayClientMode
  clientVersion?: string
  clientDisplayName?: string
  deviceFamily?: string

  // Device identity path (for ED25519 auth)
  identityPath?: string

  // Timeouts
  requestTimeoutMs?: number
  connectTimeoutMs?: number

  // Event callbacks
  onEvent?: (event: GatewayEvent) => void
  onChatEvent?: (payload: ChatEventPayload) => void
  onTick?: (payload: TickEventPayload) => void
  onShutdown?: (payload: ShutdownEventPayload) => void
  onConnected?: () => void
  onReady?: (hello: HelloOk) => void
  onDisconnected?: (reason: string) => void
  onError?: (error: Error) => void
}

// === Request Options ===
export interface RequestOptions {
  timeoutMs?: number
  expectFinal?: boolean
}

// === Gateway Error ===
export class GatewayClientError extends Error {
  readonly code: string
  readonly details?: unknown

  constructor(error: { code?: string; message?: string; details?: unknown }) {
    super(error.message ?? 'gateway request failed')
    this.name = 'GatewayClientError'
    this.code = error.code ?? 'UNKNOWN'
    this.details = error.details
  }
}
