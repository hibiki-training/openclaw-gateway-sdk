# @hibiki_j/openclaw-sdk

[![npm version](https://img.shields.io/npm/v/@hibiki_j/openclaw-sdk.svg)](https://www.npmjs.com/package/@hibiki_j/openclaw-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Pure Node.js SDK for openclaw-gateway WebSocket communication. Zero production dependencies.

## Installation

```bash
npm install @hibiki_j/openclaw-sdk ws
# or
pnpm add @hibiki_j/openclaw-sdk ws
# or
yarn add @hibiki_j/openclaw-sdk ws
```

> **Note:** `ws` is a peer dependency and must be installed separately.

## Quick Start

```typescript
import { GatewayClient } from '@hibiki_j/openclaw-sdk'

const client = new GatewayClient({
  url: 'ws://127.0.0.1:18789',
  token: 'your-gateway-token',
})

await client.connect()
console.log('Connected:', client.helloOk)

// Create a session and send a message
const session = await client.sessions.create({ label: 'My Session' })
await client.sessions.send({ key: session.key, message: 'Hello!' })

// Listen for chat events
client.on('chat.message', (event) => {
  console.log('Response:', event.payload.text)
})

// Graceful shutdown
await client.close()
```

## Features

- **WebSocket Communication** - Full duplex communication with automatic reconnection
- **ED25519 Device Authentication** - Secure device identity with automatic key generation
- **Session Management** - Create, list, delete, reset, and compact sessions
- **Chat API** - Send messages, stream events, query history, abort requests
- **Cron Jobs** - Schedule and manage timed tasks
- **Skills Management** - Install, update, and manage skills
- **Config Management** - Local and remote configuration with type-safe access
- **Channel Management** - Monitor and configure IM channels (Feishu, QQ Bot)

## API Reference

### Client

```typescript
import { GatewayClient } from '@hibiki_j/openclaw-sdk'

const client = new GatewayClient({
  url: 'ws://127.0.0.1:18789',  // Gateway URL
  token: 'your-token',          // Auth token
  clientId: 'gateway-client',   // Client identifier (see whitelist below)
  identityPath: '~/.openclaw/device-identity.json', // Device identity
})
```

### Client ID Whitelist

The server only accepts these client IDs:
`gateway-client` | `cli` | `node-host` | `webchat-ui` | `openclaw-tui` | `openclaw-macos` | `openclaw-ios` | `openclaw-android` | `test` | `fingerprint` | `openclaw-probe`

### Methods

| Module | Methods |
|--------|---------|
| `client.chat` | `send()`, `abort()`, `history()` |
| `client.sessions` | `create()`, `send()`, `list()`, `delete()`, `reset()`, `compact()`, `preview()`, `patch()` |
| `client.skills` | `status()`, `installByClawhub()`, `installLocal()`, `update()`, `updateAll()`, `bins()` |
| `client.cron` | `list()`, `status()`, `add()`, `update()`, `remove()`, `run()`, `runs()` |
| `client.config` | `get()`, `set()`, `apply()`, `patch()`, `schema()`, `schemaLookup()` |
| `client.channels` | `status()`, `logout()` |

### Events

```typescript
client.on('chat.message', (event) => { /* ... */ })
client.on('chat.messageDelta', (event) => { /* ... */ })
client.on('chat.messageEnd', (event) => { /* ... */ })
client.on('session.created', (event) => { /* ... */ })
client.on('session.deleted', (event) => { /* ... */ })
client.on('skill.event', (event) => { /* ... */ })
client.on('cron.triggered', (event) => { /* ... */ })
```

### Device Authentication

```typescript
import {
  loadOrCreateDeviceIdentity,
  buildDeviceAuthPayload,
  signDevicePayload
} from '@hibiki_j/openclaw-sdk'

// Load or create ED25519 identity (stored at ~/.openclaw/device-identity.json)
const identity = loadOrCreateDeviceIdentity()

// Build v3 pipe-delimited auth payload
const payload = buildDeviceAuthPayload({
  deviceId: identity.deviceId,
  clientId: 'gateway-client',
  mode: 'device',
  role: 'user',
  scopes: ['chat', 'sessions'],
  ts: Date.now(),
  token: 'your-token',
  nonce: 'challenge-nonce',
})

// Sign with private key
const signature = signDevicePayload(identity.privateKeyPem, payload)
```

### Local Config Management

```typescript
import { ConfigManager } from '@hibiki_j/openclaw-sdk'

const manager = new ConfigManager('~/.openclaw/config.json')

// Load config
const config = await manager.loadAll()

// Update gateway config
await manager.setGatewayConfig({
  url: 'ws://example.com:18789',
  token: 'new-token',
})

// Configure IM channels
await manager.setChannelsConfig({
  feishu: { appId: 'xxx', appSecret: 'xxx', enabled: true },
  qqBot: { botId: 'xxx', token: 'xxx', enabled: true },
})
```

## Examples

See the [examples](./examples/README.md) directory for complete usage examples:

| Example | Description |
|---------|-------------|
| [quick-start.ts](./examples/quick-start.ts) | Minimal connection + session + message |
| [chat-demo.ts](./examples/chat-demo.ts) | Chat events, history, abort |
| [sessions-demo.ts](./examples/sessions-demo.ts) | Session CRUD, compact, reset |
| [cron-demo.ts](./examples/cron-demo.ts) | Cron job management |
| [skills-demo.ts](./examples/skills-demo.ts) | Skill status, install, update |
| [config-demo.ts](./examples/config-demo.ts) | Local + remote config |
| [channels-demo.ts](./examples/channels-demo.ts) | Channel status + IM config |
| [device-auth.ts](./examples/device-auth.ts) | ED25519 authentication details |
| [event-monitor.ts](./examples/event-monitor.ts) | Full event monitoring |

## Development

```bash
# Install dependencies
pnpm install

# Build
pnpm build

# Watch mode
pnpm dev

# Run tests
pnpm test

# Test with coverage
pnpm test:coverage

# Type check
pnpm typecheck
```

## Requirements

- Node.js >= 18.0.0
- ws >= 8.0.0 (peer dependency)

## File Locations

| File | Path |
|------|------|
| SDK Config | `~/.openclaw/config.json` |
| IM Channels | `~/.openclaw/im-channels.json` |
| Device Identity | `~/.openclaw/device-identity.json` |

All files are written with `0600` permissions for security.

## License

[MIT](./LICENSE)
