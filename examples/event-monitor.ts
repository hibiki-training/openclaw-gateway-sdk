/**
 * Event Monitor - 事件监听与生命周期管理
 *
 * 用法: npx tsx examples/event-monitor.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 监听所有网关事件
 *   - 处理 tick / shutdown / chat 等生命周期事件
 *   - 优雅关闭 (Ctrl+C)
 */

import path from 'node:path'
import os from 'node:os'
import {
  GatewayClient,
  type GatewayEvent,
  type ChatEventPayload,
  type TickEventPayload,
  type ShutdownEventPayload,
} from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  // 连接成功
  onReady: (hello) => {
    console.log(`[Ready] server=${hello.server.version} connId=${hello.server.connId}`)
    console.log(`[Ready] tick interval=${hello.policy.tickIntervalMs}ms`)
    console.log(`[Ready] methods: ${hello.features.methods.join(', ')}`)
  },

  // 连接断开
  onDisconnected: (reason) => {
    console.log(`[Disconnected] reason: ${reason}`)
  },

  // 错误
  onError: (err) => {
    console.error(`[Error] ${err.message}`)
  },

  // Tick 心跳
  onTick: (payload: TickEventPayload) => {
    console.log(`[Tick] ts=${payload.ts}`)
  },

  // 聊天事件
  onChatEvent: (payload: ChatEventPayload) => {
    console.log(
      `[ChatEvent] session=${payload.sessionKey ?? payload.sessionId} type=${payload.type}` +
      (payload.content ? ` content="${payload.content.slice(0, 50)}"` : '')
    )
  },

  // 网关关闭通知
  onShutdown: (payload: ShutdownEventPayload) => {
    console.log(
      `[Shutdown] reason="${payload.reason}"` +
      (payload.restartExpectedMs
        ? ` restart in ~${payload.restartExpectedMs}ms`
        : '')
    )
  },

  // 所有事件的兜底处理
  onEvent: (event: GatewayEvent) => {
    if (event.event !== 'tick') {
      console.log(
        `[Event] ${event.event} seq=${event.seq ?? 'N/A'} stateVersion=${event.stateVersion ?? 'N/A'}`
      )
    }
  },
})

// ---- 启动 & 优雅关闭 ----

client.start()
console.log('Event monitor started. Press Ctrl+C to exit.')

function gracefulShutdown(): void {
  console.log('\nShutting down...')
  client.stop()
  process.exit(0)
}

process.on('SIGINT', gracefulShutdown)
process.on('SIGTERM', gracefulShutdown)
