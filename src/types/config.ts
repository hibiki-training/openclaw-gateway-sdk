// Config types

export interface SDKConfig {
  gateway?: GatewayConfig
  channels?: ChannelsConfig
}

export interface GatewayConfig {
  url: string
  token?: string
  password?: string
}

export interface FeishuConfig {
  appId: string
  appSecret: string
  enabled: boolean
}

export interface QQBotConfig {
  botId: string
  token: string
  enabled: boolean
}

export interface ChannelsConfig {
  feishu?: FeishuConfig
  qqBot?: QQBotConfig
}

// IM Channel types (re-exported for compatibility)
export type { IMChannelsConfig, FeishuChannelConfig, QQBotChannelConfig } from './channels.js'
