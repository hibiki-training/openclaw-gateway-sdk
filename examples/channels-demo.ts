/**
 * Channels Demo - 渠道状态与 IM 渠道配置
 *
 * 用法: npx tsx examples/channels-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   1. 通过 RPC 查看渠道连接状态
 *   2. 通过本地文件配置 IM 渠道（飞书、QQ Bot）
 */

import path from 'node:path'
import os from 'node:os'
import {
  GatewayClient,
  configureFeishu,
  configureQQBot,
  disableFeishu,
  disableQQBot,
  loadIMChannelsConfig,
} from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

// ============================================================
// Part 1: 远程渠道状态 (ChannelsMethods via RPC)
// ============================================================

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: () => demoRemoteChannels(),
  onError: (err) => console.error('[Error]', err.message),
})

async function demoRemoteChannels(): Promise<void> {
  try {
    console.log('=== Channels Status ===')
    const status = await client.channels.status()
    console.log('Channel order:', status.channelOrder.join(', '))
    console.log('Labels:', JSON.stringify(status.channelLabels))

    for (const [channelId, accounts] of Object.entries(status.channelAccounts)) {
      console.log(`\n  Channel: ${channelId}`)
      for (const acct of accounts) {
        console.log(
          `    [${acct.accountId}] name=${acct.name ?? 'N/A'} enabled=${acct.enabled ?? '?'} connected=${acct.connected ?? '?'}`
        )
        if (acct.lastError) {
          console.log(`      lastError: ${acct.lastError}`)
        }
      }
    }
  } catch (err) {
    console.error('Remote channels demo failed:', err)
  } finally {
    client.stop()
    await demoIMChannelsConfig()
    process.exit(0)
  }
}

// ============================================================
// Part 2: 本地 IM 渠道配置
// ============================================================

async function demoIMChannelsConfig(): Promise<void> {
  console.log('\n=== IM Channels Config ===\n')

  // 配置飞书渠道
  await configureFeishu({
    appId: 'cli_xxxxx',
    appSecret: 'your-app-secret',
    enabled: true,
  })
  console.log('Feishu channel configured')

  // 配置 QQ Bot 渠道
  await configureQQBot({
    appId: '1024xxxxx',
    appSecret: 'your-app-secret',
    enabled: true,
  })
  console.log('QQ Bot channel configured')

  // 读取当前配置
  const config = await loadIMChannelsConfig()
  console.log('Current IM channels config:', JSON.stringify(config, null, 2))
}

client.start()
