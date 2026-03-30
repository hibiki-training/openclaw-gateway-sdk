/**
 * Config Demo - 配置管理
 *
 * 用法: npx tsx examples/config-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   1. ConfigManager - 本地配置文件管理
 *   2. ConfigMethods - 远程网关配置读写（raw 格式）
 */

import path from 'node:path'
import os from 'node:os'
import { GatewayClient, ConfigManager } from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

// ============================================================
// Part 1: 本地配置 (ConfigManager)
// ============================================================

async function demoLocalConfig(): Promise<void> {
  console.log('=== Local ConfigManager ===\n')

  const config = new ConfigManager()

  // 读取网关配置
  const gatewayConfig = await config.getGatewayConfig()
  console.log('Gateway config:', gatewayConfig)

  // 按路径读取配置
  const url = await config.load<string>('gateway.url')
  console.log('gateway.url =', url)

  // 配置文件路径
  console.log('Config file:', config.getConfigPath())
}

// ============================================================
// Part 2: 远程网关配置 (ConfigMethods via RPC)
// ============================================================

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: () => demoRemoteConfig(),
  onError: (err) => console.error('[Error]', err.message),
})

async function demoRemoteConfig(): Promise<void> {
  try {
    // 1. 读取完整配置
    console.log('\n=== Remote Config: Get ===')
    const raw = await client.config.get()
    console.log('Raw config:', raw.slice(0, 200) + (raw.length > 200 ? '...' : ''))

    // 2. 查看配置 Schema
    console.log('\n=== Remote Config: Schema ===')
    const schemaResponse = await client.config.schema()
    console.log('Schema version:', schemaResponse.version)

    // 3. 查看单个 key 的 schema
    console.log('\n=== Remote Config: Schema Lookup ===')
    try {
      const lookup = await client.config.schemaLookup('model')
      if (lookup) {
        console.log('Path:', lookup.path)
        console.log('Children:', lookup.children.map(c => c.key).join(', '))
      }
    } catch (e: any) {
      console.log('Schema lookup failed:', e.message ?? e)
    }

    // 4. 写入配置（patch 方式，需要 baseHash）
    console.log('\n=== Remote Config: Patch ===')
    try {
      const baseHash = raw.split('\n').find(l => l.startsWith('# hash:'))?.slice(7).trim()
      await client.config.patch('model.default: claude-sonnet-4-20250514\n', baseHash)
      console.log('Config patched')
    } catch (e: any) {
      console.log('Config patch skipped:', e.message ?? e)
    }
  } catch (err) {
    console.error('Remote config demo failed:', err)
  } finally {
    client.stop()
    process.exit(0)
  }
}

// 先跑本地 demo，再连接网关跑远程 demo
demoLocalConfig()
  .then(() => client.start())
  .catch((err) => {
    console.error('Local config demo failed:', err)
    process.exit(1)
  })
