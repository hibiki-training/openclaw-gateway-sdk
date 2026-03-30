// Config management module
export { ConfigManager, type ConfigManagerOptions } from './manager.js'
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
} from './im-channels.js'
