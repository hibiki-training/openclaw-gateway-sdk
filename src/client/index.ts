// Gateway client module
export { GatewayClient } from './gateway-client.js'
export type { GatewayClientOptions, RequestOptions, GatewayClientError } from '../types/gateway.js'
export {
  loadOrCreateDeviceIdentity,
  signDevicePayload,
  publicKeyRawBase64UrlFromPem,
  buildDeviceAuthPayload,
  type DeviceIdentity,
} from './auth.js'
