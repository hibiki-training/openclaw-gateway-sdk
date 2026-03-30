import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CronMethods, type CronJobCreateParams, type CronJobUpdateParams } from './cron.js'

describe('CronMethods', () => {
  let methods: CronMethods
  let mockClient: { request: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    mockClient = { request: vi.fn() }
    methods = new CronMethods(mockClient as any)
  })

  describe('list', () => {
    it('should call client.request and return jobs array', async () => {
      const jobs = [{
        id: 'job-1', name: 'Test', enabled: true,
        createdAtMs: 1000, updatedAtMs: 2000,
        schedule: { kind: 'cron', expr: '0 * * * *' },
        sessionTarget: 'main', wakeMode: 'now',
        payload: { kind: 'systemEvent', text: 'test' },
        state: {},
      }]
      mockClient.request.mockResolvedValue({ jobs })

      const result = await methods.list()

      expect(mockClient.request).toHaveBeenCalledWith('cron.list', undefined)
      expect(result).toEqual(jobs)
    })

    it('should return empty array if no jobs', async () => {
      mockClient.request.mockResolvedValue({})

      const result = await methods.list()

      expect(result).toEqual([])
    })

    it('should pass params', async () => {
      mockClient.request.mockResolvedValue({ jobs: [] })

      await methods.list({ limit: 10, enabled: 'enabled' })

      expect(mockClient.request).toHaveBeenCalledWith('cron.list', {
        limit: 10,
        enabled: 'enabled',
      })
    })
  })

  describe('status', () => {
    it('should call client.request for cron.status', async () => {
      const statusResult = { enabled: true, running: ['job-1'] }
      mockClient.request.mockResolvedValue(statusResult)

      const result = await methods.status()

      expect(mockClient.request).toHaveBeenCalledWith('cron.status')
      expect(result).toEqual(statusResult)
    })
  })

  describe('add', () => {
    it('should call client.request with job params', async () => {
      const params: CronJobCreateParams = {
        name: 'New Job',
        schedule: { kind: 'cron', expr: '*/5 * * * *' },
        sessionTarget: 'main',
        wakeMode: 'now',
        payload: { kind: 'systemEvent', text: 'hello' },
        enabled: true,
      }
      const jobResult = { id: 'job-new', ...params }
      mockClient.request.mockResolvedValue(jobResult)

      const result = await methods.add(params)

      expect(mockClient.request).toHaveBeenCalledWith('cron.add', params)
      expect(result).toEqual(jobResult)
    })
  })

  describe('update', () => {
    it('should call client.request with update params', async () => {
      const params: CronJobUpdateParams = {
        id: 'job-123',
        patch: { enabled: false },
      }
      const jobResult = { id: 'job-123', name: 'Test', enabled: false }
      mockClient.request.mockResolvedValue(jobResult)

      const result = await methods.update(params)

      expect(mockClient.request).toHaveBeenCalledWith('cron.update', params)
      expect(result).toEqual(jobResult)
    })

    it('should support jobId param', async () => {
      mockClient.request.mockResolvedValue({ id: 'j1' })

      await methods.update({ jobId: 'j1', patch: { enabled: true } })

      expect(mockClient.request).toHaveBeenCalledWith('cron.update', {
        jobId: 'j1',
        patch: { enabled: true },
      })
    })
  })

  describe('remove', () => {
    it('should call client.request with id', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.remove({ id: 'job-123' })

      expect(mockClient.request).toHaveBeenCalledWith('cron.remove', { id: 'job-123' })
    })

    it('should support jobId param', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.remove({ jobId: 'j1' })

      expect(mockClient.request).toHaveBeenCalledWith('cron.remove', { jobId: 'j1' })
    })
  })

  describe('run', () => {
    it('should call client.request with id and no mode', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.run({ id: 'job-123' })

      expect(mockClient.request).toHaveBeenCalledWith('cron.run', { id: 'job-123', mode: undefined })
    })

    it('should call client.request with mode', async () => {
      mockClient.request.mockResolvedValue(undefined)

      await methods.run({ id: 'job-123' }, 'force')

      expect(mockClient.request).toHaveBeenCalledWith('cron.run', { id: 'job-123', mode: 'force' })
    })
  })

  describe('runs', () => {
    it('should call client.request with no params', async () => {
      const runsResult = { entries: [], total: 0, offset: 0, limit: 50, hasMore: false, nextOffset: null }
      mockClient.request.mockResolvedValue(runsResult)

      const result = await methods.runs()

      expect(mockClient.request).toHaveBeenCalledWith('cron.runs', undefined)
      expect(result).toEqual(runsResult)
    })

    it('should call client.request with params', async () => {
      const runsResult = {
        entries: [{ ts: 1000, jobId: 'job-123', action: 'finished' as const, status: 'ok' as const }],
        total: 1,
        offset: 0,
        limit: 10,
        hasMore: false,
        nextOffset: null,
      }
      mockClient.request.mockResolvedValue(runsResult)

      const result = await methods.runs({ id: 'job-123', limit: 10 })

      expect(mockClient.request).toHaveBeenCalledWith('cron.runs', { id: 'job-123', limit: 10 })
      expect(result).toEqual(runsResult)
    })
  })
})
