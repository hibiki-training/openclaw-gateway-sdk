import { describe, it, expect } from 'vitest'
import {
  isResponseFrame,
  isEventFrame,
  isRequestFrame,
  type ResponseFrame,
  type EventFrame,
  type RequestFrame,
} from './protocol.js'

describe('protocol type guards', () => {
  describe('isResponseFrame', () => {
    it('should return true for valid response frame', () => {
      const frame: ResponseFrame = { type: 'res', id: '1', ok: true, payload: {} }
      expect(isResponseFrame(frame)).toBe(true)
    })

    it('should return true for error response frame', () => {
      const frame: ResponseFrame = {
        type: 'res', id: '1', ok: false,
        error: { code: 'ERR', message: 'fail' },
      }
      expect(isResponseFrame(frame)).toBe(true)
    })

    it('should return false for request frame', () => {
      const frame = { type: 'req', id: '1', method: 'test' }
      expect(isResponseFrame(frame)).toBe(false)
    })

    it('should return false for event frame', () => {
      const frame = { type: 'event', event: 'tick' }
      expect(isResponseFrame(frame)).toBe(false)
    })

    it('should return false for null', () => {
      expect(isResponseFrame(null)).toBe(false)
    })

    it('should return false for missing id', () => {
      expect(isResponseFrame({ type: 'res', ok: true })).toBe(false)
    })

    it('should return false for missing ok', () => {
      expect(isResponseFrame({ type: 'res', id: '1' })).toBe(false)
    })
  })

  describe('isEventFrame', () => {
    it('should return true for valid event frame', () => {
      const frame: EventFrame = { type: 'event', event: 'tick', payload: { ts: 1 } }
      expect(isEventFrame(frame)).toBe(true)
    })

    it('should return false for response frame', () => {
      const frame = { type: 'res', id: '1', ok: true }
      expect(isEventFrame(frame)).toBe(false)
    })

    it('should return false for request frame', () => {
      const frame = { type: 'req', id: '1', method: 'test' }
      expect(isEventFrame(frame)).toBe(false)
    })

    it('should return false for null', () => {
      expect(isEventFrame(null)).toBe(false)
    })

    it('should return false for missing event name', () => {
      expect(isEventFrame({ type: 'event' })).toBe(false)
    })
  })

  describe('isRequestFrame', () => {
    it('should return true for valid request frame', () => {
      const frame: RequestFrame = { type: 'req', id: '1', method: 'test', params: {} }
      expect(isRequestFrame(frame)).toBe(true)
    })

    it('should return false for response frame', () => {
      const frame = { type: 'res', id: '1', ok: true }
      expect(isRequestFrame(frame)).toBe(false)
    })

    it('should return false for event frame', () => {
      const frame = { type: 'event', event: 'tick' }
      expect(isRequestFrame(frame)).toBe(false)
    })

    it('should return false for missing method', () => {
      expect(isRequestFrame({ type: 'req', id: '1' })).toBe(false)
    })
  })
})
