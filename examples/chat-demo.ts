/**
 * Chat Demo - 聊天收发与流式事件处理
 *
 * 用法: npx tsx examples/chat-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 创建会话并监听聊天事件流
 *   - 通过 chat.send / sessions.send 发送消息
 *   - 查询聊天历史
 *   - 中止对话
 */

import path from 'node:path'
import os from 'node:os'
import { GatewayClient, type ChatEventPayload } from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

let currentSessionKey: string | null = null

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: () => runChatDemo(),
  onError: (err) => console.error('[Error]', err.message),
  onChatEvent: handleChatEvent,
})

// ---- 事件处理 ----

function handleChatEvent(payload: ChatEventPayload): void {
  currentSessionKey = payload.sessionKey ?? null

  switch (payload.type) {
    case 'content':
      process.stdout.write(payload.content ?? '')
      break
    case 'thinking':
      console.log('\n[Thinking...]', payload.content ?? '')
      break
    case 'tool_use':
      console.log('\n[Tool Use]', payload.toolName, payload.toolInput)
      break
    case 'tool_result':
      console.log('\n[Tool Result]', payload.toolOutput)
      break
    case 'complete':
      console.log('\n[Complete]')
      break
    case 'error':
      console.error('\n[Chat Error]', payload.error)
      break
  }
}

// ---- 主流程 ----

async function runChatDemo(): Promise<void> {
  try {
    // 1. 创建会话
    console.log('=== Create Session ===')
    const session = await client.sessions.create({
      task: 'Chat demo',
    })
    const sessionKey = session.key!
    console.log('Session:', sessionKey)

    // 2. 发送消息（通过 chat.send）
    console.log('\n=== Send Message via chat.send ===')
    const result = await client.chat.send({
      sessionKey,
      message: 'What is the capital of France? Reply in one sentence.',
    })
    console.log('Send result:', result)

    // 3. 查询聊天历史
    console.log('\n=== Chat History ===')
    const history = await client.chat.history({
      sessionKey,
      limit: 10,
    })
    console.log(`Found ${history.messages.length} messages`)
    for (const msg of history.messages) {
      const content =
        typeof msg.content === 'string'
          ? msg.content.slice(0, 80)
          : '[multimodal]'
      console.log(`  [${msg.role}] ${content}`)
    }

    // 4. 中止对话
    if (currentSessionKey) {
      console.log('\n=== Abort Session ===')
      await client.chat.abort(currentSessionKey)
      console.log('Session aborted')
    }
  } catch (err) {
    console.error('Demo failed:', err)
  } finally {
    client.stop()
    process.exit(0)
  }
}

client.start()
