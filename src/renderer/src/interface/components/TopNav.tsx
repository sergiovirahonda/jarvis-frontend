import React from 'react'
import {
  MessageSquare,
  Brain,
  FolderOpen,
  Sunrise,
  MicOff,
  Mic
} from 'lucide-react'
import { Panel } from '../../App'
import { useVoiceStore } from '../../application/stores/voiceStore'
import StatusIndicator from './StatusIndicator'

interface TopNavProps {
  activePanel: Panel
  onPanelChange: (panel: Panel) => void
}

const NAV_ITEMS: { id: Panel; label: string; Icon: React.ComponentType<{ size?: string | number }> }[] = [
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
  { id: 'brain', label: 'Brain', Icon: Brain },
  { id: 'projects', label: 'Projects', Icon: FolderOpen },
  { id: 'briefing', label: 'Briefing', Icon: Sunrise }
]

export default function TopNav({ activePanel, onPanelChange }: TopNavProps) {
  const { isMuted, toggleMute, status, isConnected } = useVoiceStore()

  return (
    <nav className="flex items-center justify-between px-6 py-3 border-b border-jarvis-bg-border bg-jarvis-bg-surface shrink-0">
      <div className="flex items-center justify-between w-full">
        <span className="font-mono text-jarvis-accent font-medium tracking-widest text-sm uppercase">
          Jarvis
        </span>

        <div className="flex items-center gap-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => onPanelChange(id)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                transition-all duration-150
                ${activePanel === id
                  ? 'bg-jarvis-accent text-white'
                  : 'text-jarvis-text-dim hover:text-jarvis-text hover:bg-jarvis-bg-elevated'
                }
              `}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <StatusIndicator status={status} isConnected={isConnected} />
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
        </div>
      </div>
    </nav>
  )
}
