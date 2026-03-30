// Config methods: config.get, config.set, config.apply, config.patch, config.schema, config.schema.lookup

import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export interface ConfigSchemaChild {
  key: string
  path: string
  type?: string | string[]
  required: boolean
  hasChildren: boolean
}

export interface ConfigSchemaLookupResult {
  path: string
  schema: unknown
  children: ConfigSchemaChild[]
}

export interface ConfigSchemaResponse {
  schema: unknown
  uiHints: Record<string, unknown>
  version: string
  generatedAt: string
}

// === Config Methods ===
export class ConfigMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * Get the full config (raw YAML/JSON string)
   */
  async get(): Promise<string> {
    const result = await this.client.request<{ raw: string }>('config.get')
    return result.raw
  }

  /**
   * Set the full config (raw YAML/JSON string)
   */
  async set(raw: string, baseHash?: string): Promise<void> {
    await this.client.request('config.set', { raw, baseHash })
  }

  /**
   * Apply config (replaces entire config)
   */
  async apply(raw: string, opts?: {
    baseHash?: string
    sessionKey?: string
    note?: string
    restartDelayMs?: number
  }): Promise<void> {
    await this.client.request('config.apply', { raw, ...opts })
  }

  /**
   * Patch config (merge with existing)
   */
  async patch(raw: string, opts?: {
    baseHash?: string
    sessionKey?: string
    note?: string
    restartDelayMs?: number
  }): Promise<void> {
    await this.client.request('config.patch', { raw, ...opts })
  }

  /**
   * Get config schema
   */
  async schema(): Promise<ConfigSchemaResponse> {
    return this.client.request<ConfigSchemaResponse>('config.schema')
  }

  /**
   * Lookup a specific config schema path
   */
  async schemaLookup(path: string): Promise<ConfigSchemaLookupResult> {
    return this.client.request<ConfigSchemaLookupResult>('config.schema.lookup', { path })
  }
}
