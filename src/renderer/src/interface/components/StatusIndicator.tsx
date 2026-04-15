import React from 'react'
import { VoiceStatus } from '../../domain/message'

interface StatusIndicatorProps {
  status: VoiceStatus
  isConnected: boolean
}

const STATUS_CONFIG: Record<VoiceStatus, { label: string; color: string }> = {
  idle:       { label: 'Idle',       color: '#6B6B8A' },
  listening:  { label: 'Listening',  color: '#00FF88' },
  recording:  { label: 'Recording',  color: '#FF3B30' },
  processing: { label: 'Processing', color: '#FFB800' },
  speaking:   { label: 'Speaking',   color: '#7C5CFC' }
}

export default function StatusIndicator({ status, isConnected }: StatusIndicatorProps) {
  const config = STATUS_CONFIG[status]

  if (!isConnected) {
    return (
      <div className="flex items-center gap-2 text-jarvis-text-dim text-xs font-mono">
        <span className="w-2 h-2 rounded-full bg-jarvis-red" />
        Disconnected
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-xs font-mono" style={{ color: config.color }}>
      <span
        className="w-2 h-2 rounded-full animate-pulse"
        style={{ backgroundColor: config.color }}
      />
      {config.label}
    </div>
  )
}
