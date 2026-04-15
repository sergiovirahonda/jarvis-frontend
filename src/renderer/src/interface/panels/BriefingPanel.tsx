import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sunrise, RefreshCw, Volume2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getBriefing } from '@renderer/infrastructure/api/briefingApi'

export default function BriefingPanel() {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['briefing'],
    queryFn: getBriefing,
    staleTime: 1000 * 60 * 30,
    retry: 1
  })

  const handleSpeak = async () => {
    if (!data?.speak || isSpeaking) return
    setIsSpeaking(true)
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE ?? 'http://localhost:8081'}/v1/tts`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: data.speak })
        }
      )
      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer()
        const audioContext = new AudioContext()
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
        const source = audioContext.createBufferSource()
        source.connect(audioContext.destination)
        source.onended = () => setIsSpeaking(false)
        source.start()
      } else {
        setIsSpeaking(false)
      }
    } catch {
      setIsSpeaking(false)
    }
  }

  return (
    <div className="absolute inset-0 overflow-y-auto px-6 py-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Sunrise size={16} className="text-jarvis-amber" />
            <span className="font-mono text-sm text-jarvis-text-dim uppercase tracking-widest">
              Morning Briefing
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSpeak}
              disabled={!data || isSpeaking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-jarvis-text-dim hover:text-jarvis-text hover:bg-jarvis-bg-elevated transition-all disabled:opacity-40"
            >
              <Volume2 size={12} className={isSpeaking ? 'text-jarvis-accent' : ''} />
              {isSpeaking ? 'Speaking...' : 'Speak'}
            </button>
            <button
              onClick={() => {
                void refetch()
              }}
              disabled={isFetching}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-jarvis-text-dim hover:text-jarvis-text hover:bg-jarvis-bg-elevated transition-all disabled:opacity-40"
            >
              <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-20 text-jarvis-text-dim font-mono text-sm">
            Fetching briefing...
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center gap-3 py-20 text-jarvis-text-dim">
            <span className="font-mono text-sm">Failed to load briefing.</span>
            <button
              onClick={() => {
                void refetch()
              }}
              className="text-jarvis-accent text-xs font-mono hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        {data && (
          <>
            <div className="bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl px-6 py-5 mb-6">
              <p className="text-jarvis-text text-base leading-relaxed">
                {data.speak}
              </p>
              <p className="text-jarvis-text-dim text-xs font-mono mt-3">
                {new Date(data.created_at).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>

            {data.display && (
              <div
                className="
                bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl px-6 py-5
                prose prose-invert prose-sm max-w-none
                prose-headings:font-mono prose-headings:text-jarvis-text
                prose-a:text-jarvis-accent prose-a:no-underline hover:prose-a:underline
                prose-strong:text-jarvis-text
                prose-code:text-jarvis-accent prose-code:bg-jarvis-bg-elevated
                prose-code:px-1 prose-code:rounded
              "
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {data.display}
                </ReactMarkdown>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
