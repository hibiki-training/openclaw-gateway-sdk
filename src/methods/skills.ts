// Skills methods: skills.status, skills.install, skills.update, skills.bins

import type { GatewayClient } from '../client/gateway-client.js'

// === Types ===

export interface SkillsStatusParams {
  agentId?: string
}

export interface SkillInfo {
  name: string
  description?: string
  source?: string
  bundled?: boolean
  filePath?: string
  baseDir?: string
  skillKey?: string
  emoji?: string
  homepage?: string
  always?: boolean
  disabled?: boolean
  blockedByAllowlist?: boolean
  eligible?: boolean
  version?: string
  requirements?: {
    bins?: string[]
    anyBins?: string[]
    env?: string[]
    config?: string[]
    os?: string[]
  }
  missing?: {
    bins?: string[]
    anyBins?: string[]
    env?: string[]
    config?: string[]
    os?: string[]
  }
  install?: Array<{
    id: string
    kind: string
    label: string
    bins?: string[]
  }>
}

export interface SkillsStatus {
  workspaceDir?: string
  managedSkillsDir?: string
  skills: SkillInfo[]
}

export interface SkillBin {
  name: string
  path: string
  description?: string
}

// === Skills Methods ===
export class SkillsMethods {
  private client: GatewayClient

  constructor(client: GatewayClient) {
    this.client = client
  }

  /**
   * Get skills status
   */
  async status(params: SkillsStatusParams = {}): Promise<SkillsStatus> {
    return this.client.request<SkillsStatus>('skills.status', params)
  }

  /**
   * Install a skill (clawhub source)
   */
  async installByClawhub(slug: string, version?: string, opts?: {
    force?: boolean
    timeoutMs?: number
  }): Promise<void> {
    await this.client.request('skills.install', {
      source: 'clawhub',
      slug,
      version,
      force: opts?.force,
      timeoutMs: opts?.timeoutMs,
    })
  }

  /**
   * Install a skill (local source)
   */
  async installLocal(name: string, installId: string, opts?: {
    timeoutMs?: number
  }): Promise<void> {
    await this.client.request('skills.install', {
      name,
      installId,
      timeoutMs: opts?.timeoutMs,
    })
  }

  /**
   * Update a skill by key
   */
  async update(skillKey: string, opts?: {
    enabled?: boolean
    apiKey?: string
    env?: Record<string, string>
  }): Promise<void> {
    await this.client.request('skills.update', {
      skillKey,
      enabled: opts?.enabled,
      apiKey: opts?.apiKey,
      env: opts?.env,
    })
  }

  /**
   * Update all skills from clawhub
   */
  async updateAll(opts?: {
    slug?: string
    all?: boolean
  }): Promise<void> {
    await this.client.request('skills.update', {
      source: 'clawhub',
      slug: opts?.slug,
      all: opts?.all ?? true,
    })
  }

  /**
   * Get skill binaries/scripts
   */
  async bins(): Promise<string[]> {
    const result = await this.client.request<{ bins: string[] }>('skills.bins')
    return result.bins ?? []
  }
}
