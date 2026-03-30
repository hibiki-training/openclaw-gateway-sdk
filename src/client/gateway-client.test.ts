import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GatewayClientError } from '../types/gateway.js'

describe('GatewayClientError', () => {
  it('should create error with code and message', () => {
    const err = new GatewayClientError({ code: 'INVALID_REQUEST', message: 'bad params' })

    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('GatewayClientError')
    expect(err.code).toBe('INVALID_REQUEST')
    expect(err.message).toBe('bad params')
  })

  it('should default code to UNKNOWN', () => {
    const err = new GatewayClientError({})

    expect(err.code).toBe('UNKNOWN')
    expect(err.message).toBe('gateway request failed')
  })

  it('should store details', () => {
    const details = { field: 'name' }
    const err = new GatewayClientError({ code: 'ERR', message: 'fail', details })

    expect(err.details).toEqual(details)
  })
})
