import { create } from 'zustand'
import { ChatMessage } from '@renderer/domain/message'

interface SessionState {
  messages: ChatMessage[]
  sessionId: string
  briefingShown: boolean
  addMessage: (message: ChatMessage) => void
  clearMessages: () => void
  setBriefingShown: (shown: boolean) => void
}

const generateSessionId = () => crypto.randomUUID()

export const useSessionStore = create<SessionState>((set) => ({
  messages: [],
  sessionId: generateSessionId(),
  briefingShown: false,
  addMessage: (message) =>
    set((s) => ({
      messages: [...s.messages, message].sort(
        (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
      )
    })),
  clearMessages: () =>
    set({ messages: [], sessionId: generateSessionId(), briefingShown: false }),
  setBriefingShown: (briefingShown) => set({ briefingShown })
}))
