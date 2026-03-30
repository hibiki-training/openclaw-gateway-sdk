import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SkillsMethods } from './skills.js'

describe('SkillsMethods', () => {
  let methods: SkillsMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new SkillsMethods(mockClient as any)
  })

  describe('status', () => {
    it('should call client.request for skills.status', async () => {
      const statusResult = {
        workspaceDir: '/home/user/.openclaw/workspace',
        managedSkillsDir: '/home/user/.openclaw/skills',
        skills: [
          { name: 'skill-1', skillKey: 'skill-1', eligible: true },
          { name: 'skill-2', skillKey: 'skill-2', disabled: true },
        ],
      }
      mockClient.request.mockResolvedValue(statusResult)

      const result = await methods.status()

      expect(mockClient.request).toHaveBeenCalledWith('skills.status', {})
      expect(result).toEqual(statusResult)
    })

    it('should pass agentId param', async () => {
      mockClient.request.mockResolvedValue({ skills: [] })

      await methods.status({ agentId: 'main' })

      expect(mockClient.request).toHaveBeenCalledWith('skills.status', { agentId: 'main' })
    })
  })

  describe('installByClawhub', () => {
    it('should call client.request with slug and version', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.installByClawhub('my-skill', '1.0.0')

      expect(mockClient.request).toHaveBeenCalledWith('skills.install', {
        source: 'clawhub',
        slug: 'my-skill',
        version: '1.0.0',
        force: undefined,
        timeoutMs: undefined,
      })
    })

    it('should work without version', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.installByClawhub('my-skill')

      expect(mockClient.request).toHaveBeenCalledWith('skills.install', {
        source: 'clawhub',
        slug: 'my-skill',
        version: undefined,
        force: undefined,
        timeoutMs: undefined,
      })
    })

    it('should pass force and timeoutMs', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.installByClawhub('my-skill', '2.0.0', { force: true, timeoutMs: 5000 })

      expect(mockClient.request).toHaveBeenCalledWith('skills.install', {
        source: 'clawhub',
        slug: 'my-skill',
        version: '2.0.0',
        force: true,
        timeoutMs: 5000,
      })
    })
  })

  describe('installLocal', () => {
    it('should call client.request with name and installId', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.installLocal('test-skill', 'install-123')

      expect(mockClient.request).toHaveBeenCalledWith('skills.install', {
        name: 'test-skill',
        installId: 'install-123',
        timeoutMs: undefined,
      })
    })
  })

  describe('update', () => {
    it('should call client.request with skillKey', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.update('my-skill', { enabled: false })

      expect(mockClient.request).toHaveBeenCalledWith('skills.update', {
        skillKey: 'my-skill',
        enabled: false,
        apiKey: undefined,
        env: undefined,
      })
    })

    it('should pass all opts', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.update('my-skill', {
        enabled: true,
        apiKey: 'key123',
        env: { FOO: 'bar' },
      })

      expect(mockClient.request).toHaveBeenCalledWith('skills.update', {
        skillKey: 'my-skill',
        enabled: true,
        apiKey: 'key123',
        env: { FOO: 'bar' },
      })
    })
  })

  describe('updateAll', () => {
    it('should call client.request with all=true by default', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.updateAll()

      expect(mockClient.request).toHaveBeenCalledWith('skills.update', {
        source: 'clawhub',
        slug: undefined,
        all: true,
      })
    })

    it('should pass slug option', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.updateAll({ slug: 'my-skill' })

      expect(mockClient.request).toHaveBeenCalledWith('skills.update', {
        source: 'clawhub',
        slug: 'my-skill',
        all: true,
      })
    })
  })

  describe('bins', () => {
    it('should call client.request and return bins array', async () => {
      const bins = ['bin1', 'bin2']
      mockClient.request.mockResolvedValue({ bins })

      const result = await methods.bins()

      expect(mockClient.request).toHaveBeenCalledWith('skills.bins')
      expect(result).toEqual(bins)
    })

    it('should return empty array if no bins', async () => {
      mockClient.request.mockResolvedValue({})

      const result = await methods.bins()

      expect(result).toEqual([])
    })
  })
})
