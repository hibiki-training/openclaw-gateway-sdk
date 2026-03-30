# @openclaw/sdk

纯 Node.js SDK，用于 openclaw-gateway WebSocket 通信。零生产依赖。

## 技术栈

- **语言**: TypeScript 5（strict，目标 ES2022，仅 ESM）
- **构建**: tsup → `dist/index.js` + `dist/index.d.ts`
- **测试**: vitest（v8 覆盖率，node 环境，就近放置 `*.test.ts`）
- **包管理器**: pnpm 10
- **对等依赖**: ws >=8.0.0
- **运行时**: 仅 Node.js 内置模块（crypto, fs, path, os）

## 命令

```bash
pnpm build          # tsup -> dist/
pnpm dev            # tsup --watch
pnpm test           # vitest run
pnpm test:watch     # vitest --watch
pnpm test:coverage  # vitest run --coverage
pnpm typecheck      # tsc --noEmit
```

## 项目结构

```
src/
├── client/
│   ├── auth.ts              # ED25519 设备身份 + v3 管道分隔认证载荷
│   ├── gateway-client.ts    # WebSocket 客户端：连接、重连、心跳看门狗、RPC 分发
│   └── index.ts
├── config/
│   ├── manager.ts           # ConfigManager — 本地 JSON 配置文件读写（默认：~/.openclaw/config.json）
│   ├── im-channels.ts       # IM 通道配置辅助（飞书、QQ Bot）
│   └── index.ts
├── methods/
│   ├── chat.ts              # chat.send（自动 idempotencyKey）/ abort / history
│   ├── sessions.ts          # sessions.create / send / list / delete / reset / compact / preview / patch
│   ├── skills.ts            # skills.status / installByClawhub / installLocal / update / updateAll / bins
│   ├── cron.ts              # cron.list / status / add / update / remove / run / runs
│   ├── config.ts            # config.get / set / apply / patch / schema / schemaLookup（原始字符串格式）
│   ├── channels.ts          # channels.status / logout
│   └── index.ts
├── types/
│   ├── protocol.ts          # 帧类型（req/res/event）+ 类型守卫
│   ├── gateway.ts           # GatewayClientOptions, HelloOk, GatewayClientError, 事件载荷
│   ├── config.ts            # SDKConfig, GatewayConfig, ChannelsConfig
│   ├── channels.ts          # FeishuChannelConfig, QQBotChannelConfig, IMChannelsConfig
│   └── index.ts
├── utils/
│   └── index.ts             # delay, generateId, deepClone
├── constants.ts             # DEFAULT_GATEWAY_URL, PROTOCOL_VERSION=3, FRAME_TYPES, ERROR_CODES, DEFAULT_TIMEOUTS
└── index.ts                 # 统一导出

examples/
├── common.ts                # 共享 loadArgs() — 从 .env / --token / 环境变量读取令牌
├── quick-start.ts           # 最小示例：连接 + 创建会话 + 发送消息
├── chat-demo.ts             # 聊天事件流、历史记录、中止
├── sessions-demo.ts         # 会话 CRUD + compact + reset
├── cron-demo.ts             # 定时任务创建/更新/运行/历史
├── skills-demo.ts           # 技能状态、安装、更新、bins
├── config-demo.ts           # 本地 ConfigManager + 远程配置 get/set/patch
├── channels-demo.ts         # 通道状态 + IM 通道配置
├── device-auth.ts           # ED25519 身份生成、v3 载荷、签名验证
└── event-monitor.ts         # 完整事件监听器，支持优雅关闭
```

## 核心架构

### 协议

- WebSocket JSON 帧：`{ type: 'req' }` / `{ type: 'res' }` / `{ type: 'event' }`
- 协议版本：**3**（必须与服务端完全匹配）
- 连接流程：客户端打开 WS → 服务端发送带 nonce 的 `connect.challenge` 事件 → 客户端发送带认证的 `connect` 请求 → 服务端响应 `hello-ok`

### 客户端 ID 白名单

服务端拒绝未知客户端 ID。必须是以下之一：
`gateway-client` | `cli` | `node-host` | `webchat-ui` | `openclaw-tui` | `openclaw-macos` | `openclaw-ios` | `openclaw-android` | `test` | `fingerprint` | `openclaw-probe`

SDK 默认使用：`gateway-client`

### 设备认证（v3 格式）

载荷为管道分隔的位置参数（非 key:value）：
```
v3|deviceId|clientId|mode|role|scopes|ts|token|nonce|platform|deviceFamily
```
- 由 `buildDeviceAuthPayload()` 构建，通过 `signDevicePayload()` 使用 ED25519 签名
- 身份自动生成并存储于 `~/.openclaw/device-identity.json`

### RPC 方法组

所有方法类接收 `GatewayClient` 引用，并调用 `client.request(method, params)`。

| 分组 | 类 | 关键方法 |
|------|-----|----------|
| `client.chat` | ChatMethods | `send({ sessionKey, message })` — 自动生成 `idempotencyKey`，使用 `expectFinal`。`abort(sessionKey)`。`history({ sessionKey, limit })` |
| `client.sessions` | SessionsMethods | `create({ task?, label?, model? })`。`send({ key, message })` — `expectFinal`。`list({ limit? })`。`delete(key)`。`reset(key, reason?)`。`compact(key)`。`preview(keys[])`。`patch({ key, ... })` |
| `client.skills` | SkillsMethods | `status()` → `{ skills: SkillInfo[] }`。`installByClawhub(slug, version?)`。`installLocal(name, installId)`。`update(skillKey, { enabled? })`。`updateAll()`。`bins()` |
| `client.cron` | CronMethods | `list()`。`status()`。`add({ name, schedule, sessionTarget, wakeMode, payload })` — `sessionTarget:'main'` 要求 `payload.kind:'systemEvent'`。`update({ id, patch })`。`remove({ id })`。`run({ id }, mode?)`。`runs()` → `{ entries: CronRunInfo[] }` |
| `client.config` | ConfigMethods | `get()` → 原始字符串。`set(raw, baseHash?)`。`apply(raw, opts?)`。`patch(raw, opts?)`。`schema()`。`schemaLookup(path)` |
| `client.channels` | ChannelsMethods | `status()` → `{ channelOrder, channelAccounts, ... }`。`logout(channel, accountId?)` |

### 配置文件路径

- SDK 配置：`~/.openclaw/config.json`（ConfigManager）
- IM 通道：`~/.openclaw/im-channels.json`
- 设备身份：`~/.openclaw/device-identity.json`
- 所有文件以 `0o600` 权限写入

### 重连与心跳看门狗

- 指数退避：1s → 2s → 4s → ... → 最大 30s
- 心跳看门狗：若在 `2 * tickIntervalMs` 内未收到任何事件，关闭连接并触发重连

## 测试

- 测试与源码就近放置：`src/**/*.test.ts`
- Mock 模式：所有方法测试通过 `vi.fn()` mock `client.request`
- 配置/认证测试使用 `fs.mkdtempSync` 创建临时目录
- 当前：12 个测试文件，126 个测试用例

## 示例

所有示例共享 `examples/common.ts` 进行令牌加载（优先级：`--token` CLI > `examples/.env` 文件 > `OPENCLAW_GATEWAY_TOKEN` 环境变量）。

```bash
# 设置
cp .env.example examples/.env
# 编辑 examples/.env，填入你的网关令牌

# 运行
npx tsx examples/quick-start.ts
npx tsx examples/cron-demo.ts --url ws://192.168.1.100:18789
```

## 构建产物

- 格式：仅 ESM
- 入口：`dist/index.js`（25 KB）
- 类型：`dist/index.d.ts`（22 KB）
- 不打包 `ws` — 作为对等依赖
