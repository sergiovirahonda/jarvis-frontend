import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Mic, ChevronDown, ChevronUp } from 'lucide-react'
import { ChatMessage } from '@renderer/domain/message'

interface MessageBubbleProps {
  message: ChatMessage
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end w-full py-1">
        <div className="
          max-w-[60%] px-4 py-3 rounded-2xl rounded-tr-sm
          bg-jarvis-accent text-white text-sm leading-relaxed
        ">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start w-full py-1">
      <div className="flex flex-col gap-2 max-w-[70%]">
        <div className="
          px-4 py-3 rounded-2xl rounded-tl-sm
          bg-jarvis-bg-elevated border border-jarvis-bg-border
          text-jarvis-text text-sm leading-relaxed
        ">
          {(() => {
            try {
              const parsed = JSON.parse(message.content)
              return parsed.speak ?? message.content
            } catch {
              return message.content
            }
          })()}
        </div>

        {(() => {
          try {
            const parsed = JSON.parse(message.content)
            return parsed.display ?? message.display
          } catch {
            return message.display
          }
        })() && (
          <div className="
            px-4 py-4 rounded-xl
            bg-jarvis-bg-surface border border-jarvis-bg-border
            text-jarvis-text text-sm
            prose prose-invert prose-sm max-w-none
          ">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {(() => {
                try {
                  const parsed = JSON.parse(message.content)
                  return parsed.display ?? message.display
                } catch {
                  return message.display
                }
              })()}
            </ReactMarkdown>
          </div>
        )}

        {message.isVoice && (
          <button
            onClick={() => setTranscriptOpen((o) => !o)}
            className={`
              self-start flex items-center gap-1.5 px-3 py-1.5 rounded-full
              bg-jarvis-bg-elevated border border-jarvis-bg-border
              text-jarvis-text-dim text-xs font-mono
              hover:border-jarvis-accent/50 hover:text-jarvis-text
              transition-all duration-150
              ${transcriptOpen ? 'max-w-full' : ''}
            `}
          >
            <Mic size={11} className="shrink-0" />
            <span className={transcriptOpen ? '' : 'truncate max-w-[200px]'}>
              {transcriptOpen && message.transcript
                ? message.transcript
                : 'voice message'}
            </span>
            {transcriptOpen
              ? <ChevronUp size={11} className="shrink-0" />
              : <ChevronDown size={11} className="shrink-0" />
            }
          </button>
        )}
      </div>
    </div>
  )
}
