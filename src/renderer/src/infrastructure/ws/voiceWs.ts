import { WS_BASE } from '@renderer/config/api'

export type WsMessageHandler = (data: WsServerMessage) => void
export type WsAudioHandler = (chunk: ArrayBuffer) => void
export type WsStatusHandler = (connected: boolean) => void

export interface WsServerMessage {
  type: 'status' | 'response' | 'error' | 'transcript'
  message?: string
  speak?: string
  display?: string
  display_type?: string
  text?: string
}

export class VoiceWebSocket {
  private ws: WebSocket | null = null
  private mediaStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private processor: ScriptProcessorNode | null = null
  private isMuted = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private shouldReconnect = true

  constructor(
    private readonly onMessage: WsMessageHandler,
    private readonly onAudio: WsAudioHandler,
    private readonly onConnectionChange: WsStatusHandler
  ) {}

  connect(): void {
    this.shouldReconnect = true
    this._connect()
  }

  private _connect(): void {
    const url = `${WS_BASE}/ws/v1/voice`
    this.ws = new WebSocket(url)
    this.ws.binaryType = 'arraybuffer'

    this.ws.onopen = () => {
      this.onConnectionChange(true)
      this._startMic()
    }

    this.ws.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        this.onAudio(event.data)
      } else {
        try {
          const data = JSON.parse(event.data as string) as WsServerMessage
          this.onMessage(data)
        } catch {
          if (event.data === 'pong') return
        }
      }
    }

    this.ws.onclose = () => {
      this.onConnectionChange(false)
      this._stopMic()
      if (this.shouldReconnect) {
        this.reconnectTimer = setTimeout(() => this._connect(), 3000)
      }
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  private async _startMic(): Promise<void> {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        }
      })

      this.audioContext = new AudioContext({ sampleRate: 16000 })
      const source = this.audioContext.createMediaStreamSource(this.mediaStream)

      this.processor = this.audioContext.createScriptProcessor(512, 1, 1)
      this.processor.onaudioprocess = (e) => {
        if (this.isMuted) return
        if (this.ws?.readyState !== WebSocket.OPEN) return

        const float32 = e.inputBuffer.getChannelData(0)
        const int16 = new Int16Array(float32.length)
        for (let i = 0; i < float32.length; i++) {
          int16[i] = Math.max(-32768, Math.min(32767, float32[i] * 32768))
        }
        this.ws.send(int16.buffer)
      }

      source.connect(this.processor)
      this.processor.connect(this.audioContext.destination)
    } catch (err) {
      console.error('Mic access failed:', err)
    }
  }

  private _stopMic(): void {
    this.processor?.disconnect()
    this.processor = null
    this.mediaStream?.getTracks().forEach((t) => t.stop())
    this.mediaStream = null
    this.audioContext?.close()
    this.audioContext = null
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted
  }

  disconnect(): void {
    this.shouldReconnect = false
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this._stopMic()
    this.ws?.close()
    this.ws = null
  }
}
