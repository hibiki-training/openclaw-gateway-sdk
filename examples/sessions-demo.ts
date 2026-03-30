/**
 * Sessions Demo - 会话管理
 *
 * 用法: npx tsx examples/sessions-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 创建 / 列出 / 预览 / 重置 / 压缩 / 删除会话
 *   - 向会话发送消息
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

  onReady: () => runSessionsDemo(),
  onError: (err) => console.error('[Error]', err.message),
})

async function runSessionsDemo(): Promise<void> {
  try {
    // 0. 清理可能存在的同名会话
    const existing = await client.sessions.list({ limit: 100 })
    for (const s of existing.sessions) {
      if (s.label === 'sdk-demo') {
        console.log('Deleting existing sdk-demo session:', s.key)
        await client.sessions.delete(s.key)
      }
    }

    // 1. 创建会话
    console.log('=== Create Session ===')
    const session = await client.sessions.create({
      label: 'sdk-demo',
    })
    const key = session.key!
    console.log('Created session:', key)

    // 2. 向会话发送消息
    console.log('\n=== Send Message ===')
    await client.sessions.send({
      key,
      message: 'Write a hello world in TypeScript.',
    })
    console.log('Message sent')

    // 3. 列出所有会话
    console.log('\n=== List Sessions ===')
    const listResult = await client.sessions.list({ limit: 10 })
    console.log(`Total sessions: ${listResult.count}`)
    for (const s of listResult.sessions) {
      console.log(
        `  [${s.key}] status=${s.status ?? 'N/A'} model=${s.model ?? 'default'}`
      )
    }

    // 4. 预览会话
    console.log('\n=== Preview Session ===')
    const previews = await client.sessions.preview([key])
    for (const p of previews) {
      console.log('Preview:', { key: p.key, model: p.model })
    }

    // 5. 压缩上下文
    console.log('\n=== Compact Session ===')
    await client.sessions.compact(key)
    console.log('Session compacted')

    // 6. 重置会话
    console.log('\n=== Reset Session ===')
    await client.sessions.reset(key, 'reset')
    console.log('Session reset')

    // 7. 删除会话
    console.log('\n=== Delete Session ===')
    await client.sessions.delete(key)
    console.log('Session deleted')
  } catch (err) {
    console.error('Demo failed:', err)
  } finally {
    client.stop()
    process.exit(0)
  }
}

client.start()
