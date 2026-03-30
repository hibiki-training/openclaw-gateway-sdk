// WebSocket protocol types - based on openclaw gateway protocol

// === Frame Types ===
export type FrameType = 'req' | 'res' | 'event'

// === Error Shape ===
export interface GatewayError {
  code: string
  message: string
  details?: unknown
  retryable?: boolean
  retryAfterMs?: number
}

// === Request Frame ===
export interface RequestFrame {
  type: 'req'
  id: string
  method: string
  params?: unknown
}

// === Response Frame ===
export interface ResponseFrame<T = unknown> {
  type: 'res'
  id: string
  ok: boolean
  payload?: T
  error?: GatewayError
}

// === Event Frame ===
export interface EventFrame {
  type: 'event'
  event: string
  payload?: unknown
  seq?: number
  stateVersion?: string
}

// === Union Type ===
export type GatewayFrame = RequestFrame | ResponseFrame | EventFrame

// === Type Guards ===
export function isResponseFrame(frame: unknown): frame is ResponseFrame {
  return (
    typeof frame === 'object' &&
    frame !== null &&
    (frame as ResponseFrame).type === 'res' &&
    typeof (frame as ResponseFrame).id === 'string' &&
    typeof (frame as ResponseFrame).ok === 'boolean'
  )
}

export function isEventFrame(frame: unknown): frame is EventFrame {
  return (
    typeof frame === 'object' &&
    frame !== null &&
    (frame as EventFrame).type === 'event' &&
    typeof (frame as EventFrame).event === 'string'
  )
}

export function isRequestFrame(frame: unknown): frame is RequestFrame {
  return (
    typeof frame === 'object' &&
    frame !== null &&
    (frame as RequestFrame).type === 'req' &&
    typeof (frame as RequestFrame).id === 'string' &&
    typeof (frame as RequestFrame).method === 'string'
  )
}
