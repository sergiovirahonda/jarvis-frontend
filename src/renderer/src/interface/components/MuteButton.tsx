import React from 'react'
import { MicOff, Mic } from 'lucide-react'
import { useVoiceStore } from '../../application/stores/voiceStore'

export default function MuteButton() {
  const { isMuted, toggleMute } = useVoiceStore()

  return (
    <button
      onClick={toggleMute}
      title={isMuted ? 'Unmute mic' : 'Mute mic'}
      className={`
        p-2 rounded-lg transition-all duration-150
        ${isMuted
          ? 'bg-jarvis-red/20 text-jarvis-red hover:bg-jarvis-red/30'
          : 'text-jarvis-text-dim hover:text-jarvis-text hover:bg-jarvis-bg-elevated'
        }
      `}
    >
      {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
    </button>
  )
}
