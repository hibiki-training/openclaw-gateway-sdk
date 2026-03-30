/**
 * @openclaw/sdk
 * Pure Node.js SDK for openclaw-gateway communication
 */

// === Constants ===
export * from './constants.js'

// === Client ===
export { GatewayClient } from './client/index.js'
export type {
  GatewayClientOptions,
  RequestOptions,
  GatewayClientError,
} from './types/gateway.js'
export {
  loadOrCreateDeviceIdentity,
  signDevicePayload,
  publicKeyRawBase64UrlFromPem,
  buildDeviceAuthPayload,
  type DeviceIdentity,
} from './client/index.js'

// === RPC Methods ===
export { ChatMethods } from './methods/chat.js'
export type {
  ChatSendParams,
  ChatSendResult,
  ChatMessage,
  ChatContent,
  ChatHistoryParams,
  ChatHistoryResult,
} from './methods/chat.js'

export { SessionsMethods } from './methods/sessions.js'
export type {
  SessionInfo,
  SessionsListParams,
  SessionsListResult,
  SessionCreateParams,
  SessionSendParams,
  SessionPatchParams,
} from './methods/sessions.js'

export { SkillsMethods } from './methods/skills.js'
export type {
  SkillsStatus,
  SkillInfo,
  SkillBin,
} from './methods/skills.js'

export { CronMethods } from './methods/cron.js'
export type {
  CronJob,
  CronSchedule,
  CronPayload,
  CronDelivery,
  CronSessionTarget,
  CronWakeMode,
  CronJobCreateParams,
  CronJobUpdateParams,
  CronRunInfo,
  CronRunsResult,
} from './methods/cron.js'

export { ConfigMethods } from './methods/config.js'
export type {
  ConfigSchemaResponse,
  ConfigSchemaLookupResult,
  ConfigSchemaChild,
} from './methods/config.js'

export { ChannelsMethods } from './methods/channels.js'
export type {
  ChannelAccountSnapshot,
  ChannelsStatusResult,
} from './methods/channels.js'

// === Config Management ===
export { ConfigManager } from './config/index.js'
export type { ConfigManagerOptions } from './config/index.js'
export {
  loadIMChannelsConfig,
  saveIMChannelsConfig,
  configureFeishu,
  configureQQBot,
  disableFeishu,
  disableQQBot,
  type FeishuChannelConfig,
  type QQBotChannelConfig,
  type IMChannelsConfig,
} from './config/index.js'

// === Types ===
export * from './types/index.js'

// === Utils ===
export * from './utils/index.js'
