import React, { useEffect, useRef, useCallback, useState } from 'react'
import { Send } from 'lucide-react'
import { useVoiceStore } from '@renderer/application/stores/voiceStore'
import { useSessionStore } from '@renderer/application/stores/sessionStore'
import { VoiceWebSocket, WsServerMessage } from '@renderer/infrastructure/ws/voiceWs'
import { sendMessage } from '@renderer/infrastructure/api/messagesApi'
import { getBriefing } from '@renderer/infrastructure/api/briefingApi'
import { ChatMessage, VoiceStatus } from '@renderer/domain/message'
import MessageBubble from '../components/MessageBubble'
import AudioPlayer from '../components/AudioPlayer'

export default function ChatPanel() {
  const { setStatus, setConnected, isMuted } = useVoiceStore()
  const { messages, addMessage, sessionId, briefingShown, setBriefingShown } = useSessionStore()
  const [textInput, setTextInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const wsRef = useRef<VoiceWebSocket | null>(null)
  const audioPlayerRef = useRef<AudioPlayer | null>(null)
  const audioBufferRef = useRef<ArrayBuffer[]>([])
  const isCollectingAudioRef = useRef(false)
  const threadRef = useRef<HTMLDivElement>(null)
  const currentTranscriptRef = useRef<string>('')

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    wsRef.current?.setMuted(isMuted)
  }, [isMuted])

  const handleWsMessage = useCallback((data: WsServerMessage) => {
    if (data.type === 'status') {
      setStatus(data.message as VoiceStatus)

      if (data.message === 'speaking') {
        isCollectingAudioRef.current = true
        audioBufferRef.current = []
      }

      if (data.message === 'listening' && isCollectingAudioRef.current) {
        isCollectingAudioRef.current = false
        audioPlayerRef.current?.play(audioBufferRef.current)
        audioBufferRef.current = []
      }
    }

    if (data.type === 'response' && data.speak) {
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'jarvis',
        content: data.speak,
        display: data.display ?? null,
        timestamp: new Date(),
        isVoice: true,
        transcript: currentTranscriptRef.current || undefined
      }
      addMessage(msg)
      currentTranscriptRef.current = ''
    }

    if (data.type === 'transcript' && data.text) {
      currentTranscriptRef.current = data.text
    }
  }, [setStatus, addMessage])

  const handleAudio = useCallback((chunk: ArrayBuffer) => {
    if (isCollectingAudioRef.current) {
      audioBufferRef.current.push(chunk)
    }
  }, [])

  useEffect(() => {
    audioPlayerRef.current = new AudioPlayer()

    const ws = new VoiceWebSocket(
      handleWsMessage,
      handleAudio,
      (connected) => {
        setConnected(connected)
        if (connected) setStatus('listening')
        else setStatus('idle')
      }
    )
    wsRef.current = ws
    ws.connect()

    return () => {
      ws.disconnect()
      audioPlayerRef.current?.destroy()
    }
  }, [handleWsMessage, handleAudio, setConnected, setStatus])

  useEffect(() => {
    if (briefingShown) return

    const fetchBriefing = async () => {
      try {
        const briefing = await getBriefing()
        if (!briefing.speak) return

        const briefingMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'jarvis',
          content: briefing.speak,
          display: briefing.display ?? null,
          timestamp: new Date(),
          isVoice: false
        }
        addMessage(briefingMsg)
        setBriefingShown(true)
        try {
          const ttsResponse = await fetch(
            `${import.meta.env.VITE_API_BASE ?? 'http://localhost:8081'}/v1/tts`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: briefing.speak })
            }
          )
          if (ttsResponse.ok) {
            const audioBuffer = await ttsResponse.arrayBuffer()
            audioPlayerRef.current?.play([audioBuffer])
          }
        } catch {
          // TTS failure is non-critical
        }
      } catch (err) {
        console.warn('Briefing fetch failed:', err)
      }
    }

    const timer = setTimeout(() => {
      void fetchBriefing()
    }, 1500)
    return () => clearTimeout(timer)
  }, [briefingShown, setBriefingShown, addMessage])

  const handleSendText = async () => {
    const content = textInput.trim()
    if (!content || isSending) return

    setTextInput('')
    setIsSending(true)

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      display: null,
      timestamp: new Date(),
      isVoice: false
    }
    addMessage(userMsg)

    try {
      const response = await sendMessage({ content, session_id: sessionId })
      const jarvisMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'jarvis',
        content: response.speak,
        display: response.display ?? null,
        timestamp: new Date(),
        isVoice: false
      }
      addMessage(jarvisMsg)
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setIsSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSendText()
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-jarvis-bg-base">
      <div ref={threadRef} className="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-jarvis-text-dim">
            <span className="font-mono text-jarvis-accent text-2xl font-medium tracking-widest">
              JARVIS
            </span>
            <span className="text-sm">Listening. Speak or type to begin.</span>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
      </div>

      <div className="shrink-0 px-6 py-4 border-t border-jarvis-bg-border bg-jarvis-bg-surface">
        <div className="flex items-center gap-3 max-w-4xl mx-auto">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="
              flex-1 bg-jarvis-bg-elevated border border-jarvis-bg-border rounded-xl
              px-4 py-3 text-jarvis-text text-sm placeholder:text-jarvis-text-dim
              focus:outline-none focus:border-jarvis-accent transition-colors
              font-sans
            "
          />
          <button
            onClick={() => {
              void handleSendText()
            }}
            disabled={!textInput.trim() || isSending}
            className="
              p-3 rounded-xl bg-jarvis-accent hover:bg-jarvis-accent-dim
              disabled:opacity-30 disabled:cursor-not-allowed
              transition-all duration-150 shrink-0
            "
          >
            <Send size={16} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  )
}
