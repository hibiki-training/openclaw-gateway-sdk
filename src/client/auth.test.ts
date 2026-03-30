import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import {
  loadOrCreateDeviceIdentity,
  signDevicePayload,
  publicKeyRawBase64UrlFromPem,
  buildDeviceAuthPayload,
} from './auth.js'

describe('auth', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-test-'))
  })

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  describe('loadOrCreateDeviceIdentity', () => {
    it('should create new identity if file does not exist', () => {
      const filePath = path.join(tempDir, 'identity.json')
      const identity = loadOrCreateDeviceIdentity(filePath)

      expect(identity.deviceId).toBeTruthy()
      expect(identity.publicKeyPem).toContain('BEGIN PUBLIC KEY')
      expect(identity.privateKeyPem).toContain('BEGIN PRIVATE KEY')
      expect(fs.existsSync(filePath)).toBe(true)
    })

    it('should persist identity to file', () => {
      const filePath = path.join(tempDir, 'identity.json')
      const id1 = loadOrCreateDeviceIdentity(filePath)
      const id2 = loadOrCreateDeviceIdentity(filePath)

      expect(id1.deviceId).toBe(id2.deviceId)
      expect(id1.publicKeyPem).toBe(id2.publicKeyPem)
      expect(id1.privateKeyPem).toBe(id2.privateKeyPem)
    })

    it('should set file permissions to 0600', () => {
      const filePath = path.join(tempDir, 'identity.json')
      loadOrCreateDeviceIdentity(filePath)

      const stats = fs.statSync(filePath)
      expect(stats.mode & 0o777).toBe(0o600)
    })

    it('should store valid JSON with version 1', () => {
      const filePath = path.join(tempDir, 'identity.json')
      loadOrCreateDeviceIdentity(filePath)

      const stored = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      expect(stored.version).toBe(1)
      expect(typeof stored.deviceId).toBe('string')
      expect(typeof stored.publicKeyPem).toBe('string')
      expect(typeof stored.privateKeyPem).toBe('string')
      expect(typeof stored.createdAtMs).toBe('number')
    })

    it('should regenerate if file is invalid JSON', () => {
      const filePath = path.join(tempDir, 'identity.json')
      fs.writeFileSync(filePath, 'not valid json')

      const identity = loadOrCreateDeviceIdentity(filePath)
      expect(identity.deviceId).toBeTruthy()
    })

    it('should regenerate if file has invalid version', () => {
      const filePath = path.join(tempDir, 'identity.json')
      fs.writeFileSync(filePath, JSON.stringify({ version: 99, deviceId: 'x' }))

      const identity = loadOrCreateDeviceIdentity(filePath)
      expect(identity.deviceId).toBeTruthy()
    })

    it('should create parent directories if needed', () => {
      const filePath = path.join(tempDir, 'deep', 'nested', 'identity.json')
      const identity = loadOrCreateDeviceIdentity(filePath)

      expect(identity.deviceId).toBeTruthy()
      expect(fs.existsSync(filePath)).toBe(true)
    })
  })

  describe('signDevicePayload', () => {
    it('should produce a valid ED25519 signature', () => {
      const filePath = path.join(tempDir, 'identity.json')
      const identity = loadOrCreateDeviceIdentity(filePath)
      const payload = 'test-payload-data'

      const signature = signDevicePayload(identity.privateKeyPem, payload)

      expect(typeof signature).toBe('string')
      expect(signature.length).toBeGreaterThan(0)

      // Verify signature
      const key = crypto.createPublicKey(identity.publicKeyPem)
      const sigBuf = Buffer.from(
        signature.replaceAll('-', '+').replaceAll('_', '/'),
        'base64'
      )
      const valid = crypto.verify(null, Buffer.from(payload, 'utf8'), key, sigBuf)
      expect(valid).toBe(true)
    })

    it('should use base64url encoding (no + or /)', () => {
      const filePath = path.join(tempDir, 'identity.json')
      const identity = loadOrCreateDeviceIdentity(filePath)

      const signature = signDevicePayload(identity.privateKeyPem, 'test')
      expect(signature).not.toContain('+')
      expect(signature).not.toContain('/')
      expect(signature).not.toContain('=')
    })
  })

  describe('publicKeyRawBase64UrlFromPem', () => {
    it('should return 32-byte key as base64url', () => {
      const filePath = path.join(tempDir, 'identity.json')
      const identity = loadOrCreateDeviceIdentity(filePath)

      const raw = publicKeyRawBase64UrlFromPem(identity.publicKeyPem)

      expect(typeof raw).toBe('string')
      expect(raw).not.toContain('+')
      expect(raw).not.toContain('/')

      // Decode and check length (32 bytes for ED25519)
      const decoded = Buffer.from(
        raw.replaceAll('-', '+').replaceAll('_', '/'),
        'base64'
      )
      expect(decoded.length).toBe(32)
    })
  })

  describe('buildDeviceAuthPayload', () => {
    it('should build v3 pipe-delimited payload', () => {
      const payload = buildDeviceAuthPayload({
        deviceId: 'device123',
        clientId: 'gateway-client',
        clientMode: 'node',
        role: 'operator',
        scopes: ['operator.admin'],
        signedAtMs: 1000,
        token: 'my-token',
        nonce: 'abc123',
        platform: 'darwin',
      })

      const parts = payload.split('|')
      expect(parts[0]).toBe('v3')
      expect(parts[1]).toBe('device123')
      expect(parts[2]).toBe('gateway-client')
      expect(parts[3]).toBe('node')
      expect(parts[4]).toBe('operator')
      expect(parts[5]).toBe('operator.admin')
      expect(parts[6]).toBe('1000')
      expect(parts[7]).toBe('my-token')
      expect(parts[8]).toBe('abc123')
      expect(parts[9]).toBe('darwin')
      expect(parts[10]).toBe('')
    })

    it('should join multiple scopes with comma', () => {
      const payload = buildDeviceAuthPayload({
        deviceId: 'd',
        clientId: 'c',
        clientMode: 'node',
        role: 'r',
        scopes: ['admin', 'read', 'write'],
        signedAtMs: 0,
        token: null,
        nonce: 'n',
        platform: 'linux',
      })

      const parts = payload.split('|')
      expect(parts[5]).toBe('admin,read,write')
    })

    it('should handle null token as empty string', () => {
      const payload = buildDeviceAuthPayload({
        deviceId: 'd',
        clientId: 'c',
        clientMode: 'node',
        role: 'r',
        scopes: [],
        signedAtMs: 0,
        token: null,
        nonce: 'n',
        platform: 'linux',
      })

      const parts = payload.split('|')
      expect(parts[7]).toBe('')
    })

    it('should handle optional deviceFamily', () => {
      const payload = buildDeviceAuthPayload({
        deviceId: 'd',
        clientId: 'c',
        clientMode: 'node',
        role: 'r',
        scopes: [],
        signedAtMs: 0,
        token: null,
        nonce: 'n',
        platform: 'darwin',
        deviceFamily: 'mac',
      })

      const parts = payload.split('|')
      expect(parts[10]).toBe('mac')
    })

    it('should have exactly 11 pipe-delimited fields', () => {
      const payload = buildDeviceAuthPayload({
        deviceId: 'd',
        clientId: 'c',
        clientMode: 'node',
        role: 'r',
        scopes: [],
        signedAtMs: 0,
        token: null,
        nonce: 'n',
        platform: '',
      })

      expect(payload.split('|')).toHaveLength(11)
    })
  })
})
