import { create } from 'zustand'
import { VoiceStatus } from '@renderer/domain/message'

interface VoiceState {
  status: VoiceStatus
  isMuted: boolean
  isConnected: boolean
  setStatus: (status: VoiceStatus) => void
  setMuted: (muted: boolean) => void
  toggleMute: () => void
  setConnected: (connected: boolean) => void
}

export const useVoiceStore = create<VoiceState>((set) => ({
  status: 'idle',
  isMuted: false,
  isConnected: false,
  setStatus: (status) => set({ status }),
  setMuted: (isMuted) => set({ isMuted }),
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  setConnected: (isConnected) => set({ isConnected })
}))
