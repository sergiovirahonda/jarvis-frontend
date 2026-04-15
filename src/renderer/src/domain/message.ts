export type VoiceStatus =
  | 'idle'
  | 'listening'
  | 'recording'
  | 'processing'
  | 'speaking'

export interface JarvisResponse {
  speak: string
  display: string | null
  session_id: string | null
  created_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'jarvis'
  content: string
  display: string | null
  timestamp: Date
  isVoice?: boolean
  transcript?: string
}
