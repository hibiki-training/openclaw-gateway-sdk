/**
 * Device Auth Demo - ED25519 设备认证详解
 *
 * 用法: npx tsx examples/device-auth.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 生成 / 加载设备身份
 *   - 构建 v3 认证 payload（pipe-delimited）
 *   - 签名与验签
 *   - 带设备认证连接网关
 */

import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import {
  GatewayClient,
  loadOrCreateDeviceIdentity,
  buildDeviceAuthPayload,
  signDevicePayload,
  publicKeyRawBase64UrlFromPem,
  type DeviceIdentity,
} from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

// ============================================================
// Part 1: 设备身份管理
// ============================================================

const identityPath = path.join(os.homedir(), '.openclaw', 'device-identity.json')
const identity: DeviceIdentity = loadOrCreateDeviceIdentity(identityPath)

console.log('=== Device Identity ===')
console.log('Device ID:', identity.deviceId)
console.log('Public Key (PEM):', identity.publicKeyPem.slice(0, 64) + '...')
console.log('Identity file:', identityPath)
console.log()

// ============================================================
// Part 2: 认证 Payload 构建
// ============================================================

const nonce = crypto.randomBytes(16).toString('hex')
const signedAtMs = Date.now()

console.log('=== Auth Payload (v3 pipe-delimited) ===')

const payload = buildDeviceAuthPayload({
  deviceId: identity.deviceId,
  clientId: 'gateway-client',
  clientMode: 'node',
  role: 'operator',
  scopes: ['operator.admin'],
  signedAtMs,
  token: args.token,
  nonce,
  platform: process.platform,
})
console.log('Payload:', payload)

// 签名
const signature = signDevicePayload(identity.privateKeyPem, payload)
console.log('\nSignature:', signature.slice(0, 40) + '...')

// 公钥 (base64url)
const publicKeyB64Url = publicKeyRawBase64UrlFromPem(identity.publicKeyPem)
console.log('Public Key (base64url):', publicKeyB64Url)

// 验签
const key = crypto.createPublicKey(identity.publicKeyPem)
const sigBuf = Buffer.from(signature.replaceAll('-', '+').replaceAll('_', '/'), 'base64')
const valid = crypto.verify(null, Buffer.from(payload, 'utf8'), key, sigBuf)
console.log('Signature valid:', valid)
console.log()

// ============================================================
// Part 3: 带设备认证连接网关
// ============================================================

console.log('=== Connect with Device Auth ===')

const client = new GatewayClient({
  url: args.url,
  identityPath,
  clientId: 'gateway-client',
  clientMode: 'node',
  token: args.token,

  onReady: (hello) => {
    console.log('Authenticated! Server:', hello.server.version)
    console.log('Role:', hello.auth?.role, 'Scopes:', hello.auth?.scopes)
    client.stop()
    process.exit(0)
  },
  onError: (err) => {
    console.error('Connection error:', err.message)
    client.stop()
    process.exit(1)
  },
})

client.start()

setTimeout(() => {
  console.log('Timeout - gateway not available')
  client.stop()
  process.exit(0)
}, 15_000)
