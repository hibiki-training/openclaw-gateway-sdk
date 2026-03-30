# Examples

使用 `@openclaw/sdk` 的完整示例集合。

## 前置要求

```bash
pnpm install
pnpm add -D tsx        # 运行 TypeScript 示例
```

## Token 配置

所有示例需要网关认证 token，支持以下方式（按优先级）：

1. **`.env` 文件**（推荐）：复制 `.env.example` 为 `.env` 并填入 token
   ```bash
   cp .env.example .env
   # 编辑 .env，设置 OPENCLAW_GATEWAY_TOKEN=your-token
   ```
2. **命令行参数**：`--token <gateway-token>`
3. **环境变量**：`OPENCLAW_GATEWAY_TOKEN=<token> npx tsx examples/<example>.ts`

可选参数：
- `--url ws://host:18789` 指定网关地址（默认 `ws://127.0.0.1:18789`）

## 示例列表

| 文件 | 说明 |
|------|------|
| [quick-start.ts](./quick-start.ts) | 最小化连接 + 创建会话 + 发送消息 |
| [chat-demo.ts](./chat-demo.ts) | 聊天事件流、多模态、历史查询、中止 |
| [sessions-demo.ts](./sessions-demo.ts) | 会话 CRUD、消息发送、上下文压缩 |
| [cron-demo.ts](./cron-demo.ts) | 定时任务创建/更新/执行/历史查询 |
| [skills-demo.ts](./skills-demo.ts) | 技能状态查看、安装、更新 |
| [config-demo.ts](./config-demo.ts) | 本地 ConfigManager + 远程网关配置读写 |
| [channels-demo.ts](./channels-demo.ts) | 渠道状态监控 + IM 渠道配置（飞书、QQ Bot） |
| [device-auth.ts](./device-auth.ts) | ED25519 设备认证、v3 payload 格式详解 |
| [event-monitor.ts](./event-monitor.ts) | 事件监听、生命周期、优雅关闭 |

## 运行示例

```bash
# 使用 .env 文件中的 token
npx tsx examples/quick-start.ts

# 或通过命令行传入 token
npx tsx examples/quick-start.ts --token my-secret-token

# 指定网关地址
npx tsx examples/event-monitor.ts --url ws://192.168.1.100:18789 --token my-secret-token

# 事件监听（Ctrl+C 退出）
npx tsx examples/event-monitor.ts
```

## 认证方式

SDK 支持以下认证方式：

```typescript
// Token 认证（推荐）
{ token: 'your-token' }

// 设备证书认证（自动生成 ED25519 密钥）
{ identityPath: '~/.openclaw/device-identity.json' }

// 两者结合（token + 设备签名）
{ identityPath: '~/.openclaw/device-identity.json', token: 'your-token' }
```

详见 [device-auth.ts](./device-auth.ts)。
