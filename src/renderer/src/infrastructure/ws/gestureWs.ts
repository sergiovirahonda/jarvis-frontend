import { WS_BASE } from '@renderer/config/api'

export type GestureType =
  | 'spread'
  | 'pinch'
  | 'pan'
  | 'select'
  | 'idle'
  | 'gesture_on'
  | 'gesture_off'
  | 'track'

export interface GestureEvent {
  type: 'gesture'
  gesture: GestureType
  magnitude: number
  delta_x: number
  delta_y: number
  confidence: number
  hand_x: number
  hand_y: number
  left_x: number
  left_y: number
  right_x: number
  right_y: number
  zoom_ratio: number
}

export interface GestureStatus {
  type: 'status'
  message: 'gesture_on' | 'gesture_off' | 'error'
  detail?: string
}

export type GestureMessage = GestureEvent | GestureStatus

export class GestureWebSocket {
  private ws: WebSocket | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private shouldReconnect = true

  constructor(
    private readonly onMessage: (msg: GestureMessage) => void,
    private readonly onConnectionChange: (connected: boolean) => void
  ) {}

  connect(): void {
    this.shouldReconnect = true
    this._connect()
  }

  private _connect(): void {
    const url = `${WS_BASE}/ws/v1/gestures`
    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this.onConnectionChange(true)
    }

    this.ws.onmessage = (event) => {
      if (event.data === 'pong') return
      try {
        const msg = JSON.parse(event.data as string) as GestureMessage
        this.onMessage(msg)
      } catch {
        // ignore malformed messages
      }
    }

    this.ws.onclose = () => {
      this.onConnectionChange(false)
      if (this.shouldReconnect) {
        this.reconnectTimer = setTimeout(() => this._connect(), 3000)
      }
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  toggle(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send('toggle')
    }
  }

  disconnect(): void {
    this.shouldReconnect = false
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.ws?.close()
    this.ws = null
  }
}
