// Cron methods: cron.list, cron.add, cron.update, cron.remove, cron.run, cron.runs

import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export type CronSchedule =
  | { kind: 'at'; at: string }
  | { kind: 'every'; everyMs: number; anchorMs?: number }
  | { kind: 'cron'; expr: string; tz?: string; staggerMs?: number }

export type CronSessionTarget = 'main' | 'isolated' | 'current' | `session:${string}`
export type CronWakeMode = 'next-heartbeat' | 'now'

export type CronPayload =
  | { kind: 'systemEvent'; text: string }
  | {
      kind: 'agentTurn'
      message: string
      model?: string
      fallbacks?: string[]
      thinking?: string
      timeoutSeconds?: number
      deliver?: boolean
      channel?: string
      to?: string
    }

export interface CronDelivery {
  mode: 'none' | 'announce' | 'webhook'
  channel?: 'last' | string
  accountId?: string
  bestEffort?: boolean
  to?: string
}

export interface CronJob {
  id: string
  agentId?: string
  sessionKey?: string
  name: string
  description?: string
  enabled: boolean
  deleteAfterRun?: boolean
  createdAtMs: number
  updatedAtMs: number
  schedule: CronSchedule
  sessionTarget: CronSessionTarget
  wakeMode: CronWakeMode
  payload: CronPayload
  delivery?: CronDelivery
  state: {
    nextRunAtMs?: number
    runningAtMs?: number
    lastRunAtMs?: number
    lastRunStatus?: 'ok' | 'error' | 'skipped'
    lastError?: string
    lastDurationMs?: number
    consecutiveErrors?: number
  }
}

export interface CronJobCreateParams {
  name: string
  schedule: CronSchedule
  sessionTarget: CronSessionTarget
  wakeMode: CronWakeMode
  payload: CronPayload
  agentId?: string | null
  sessionKey?: string | null
  description?: string
  enabled?: boolean
  deleteAfterRun?: boolean
  delivery?: CronDelivery
  failureAlert?: false | {
    after?: number
    channel?: 'last' | string
    to?: string
    cooldownMs?: number
  }
}

export interface CronJobUpdateParams {
  id?: string
  jobId?: string
  patch: {
    name?: string
    schedule?: CronSchedule
    sessionTarget?: CronSessionTarget
    wakeMode?: CronWakeMode
    payload?: Partial<CronPayload>
    enabled?: boolean
    description?: string
    agentId?: string | null
    sessionKey?: string | null
    deleteAfterRun?: boolean
    delivery?: Partial<CronDelivery>
  }
}

export interface CronRunInfo {
  ts: number
  jobId: string
  action: 'finished'
  status?: 'ok' | 'error' | 'skipped'
  error?: string
  summary?: string
  durationMs?: number
  model?: string
  provider?: string
}

export interface CronRunsResult {
  entries: CronRunInfo[]
  total: number
  offset: number
  limit: number
  hasMore: boolean
  nextOffset: number | null
}

// === Cron Methods ===
export class CronMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * List all cron jobs
   */
  async list(params?: {
    includeDisabled?: boolean
    limit?: number
    offset?: number
    query?: string
    enabled?: 'all' | 'enabled' | 'disabled'
    sortBy?: 'nextRunAtMs' | 'updatedAtMs' | 'name'
    sortDir?: 'asc' | 'desc'
  }): Promise<CronJob[]> {
    const result = await this.client.request<{ jobs: CronJob[] }>('cron.list', params)
    return result.jobs ?? []
  }

  /**
   * Get cron status
   */
  async status(): Promise<{ enabled: boolean; running: string[] }> {
    return this.client.request('cron.status')
  }

  /**
   * Add a new cron job
   */
  async add(params: CronJobCreateParams): Promise<CronJob> {
    return this.client.request<CronJob>('cron.add', params)
  }

  /**
   * Update a cron job
   */
  async update(params: CronJobUpdateParams): Promise<CronJob> {
    return this.client.request<CronJob>('cron.update', params)
  }

  /**
   * Remove a cron job
   */
  async remove(idOrJobId: { id: string } | { jobId: string }): Promise<void> {
    await this.client.request('cron.remove', idOrJobId)
  }

  /**
   * Run a cron job immediately
   */
  async run(idOrJobId: { id: string } | { jobId: string }, mode?: 'due' | 'force'): Promise<void> {
    await this.client.request('cron.run', { ...idOrJobId, mode })
  }

  /**
   * Get cron run history
   */
  async runs(params?: {
    scope?: 'job' | 'all'
    id?: string
    jobId?: string
    limit?: number
    offset?: number
    status?: 'all' | 'ok' | 'error' | 'skipped'
    query?: string
    sortDir?: 'asc' | 'desc'
  }): Promise<CronRunsResult> {
    return this.client.request<CronRunsResult>('cron.runs', params)
  }
}
