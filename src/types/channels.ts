// IM Channel types

export interface FeishuChannelConfig {
  appId: string
  appSecret: string
  enabled: boolean
}

export interface QQBotChannelConfig {
  botId: string
  token: string
  enabled: boolean
}

export interface IMChannelsConfig {
  feishu?: FeishuChannelConfig
  qqBot?: QQBotChannelConfig
}
