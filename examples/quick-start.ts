/**
 * Quick Start - 最小化连接示例
 *
 * 用法:
 *   npx tsx examples/quick-start.ts --token <your-token>
 *   npx tsx examples/quick-start.ts --url ws://host:18789 --token <your-token>
 *   或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 */

import path from 'node:path'
import os from 'node:os'
import { GatewayClient } from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: async (hello) => {
    console.log('Connected to gateway:', hello.server.version)

    // 1. 创建会话
    const session = await client.sessions.create({
      task: 'SDK demo session',
    })
    console.log('Created session:', session.key ?? session.id)

    // 2. 发送消息（通过 sessions.send）
    console.log('Sending message...')
    await client.sessions.send({
      key: session.key ?? session.id!,
      message: 'Hello from SDK! Reply with a one-line greeting.',
    })
    console.log('Message sent successfully')
  },

  onError: (err) => console.error('Error:', err.message),
  onDisconnected: (reason) => console.log('Disconnected:', reason),
})

client.start()

setTimeout(() => {
  client.stop()
  process.exit(0)
}, 30_000)
