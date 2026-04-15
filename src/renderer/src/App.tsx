import React, { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import TopNav from './interface/components/TopNav'
import ChatPanel from './interface/panels/ChatPanel'
import BrainPanel from './interface/panels/BrainPanel'
import ProjectsPanel from './interface/panels/ProjectsPanel'
import BriefingPanel from './interface/panels/BriefingPanel'

const queryClient = new QueryClient()

export type Panel = 'chat' | 'brain' | 'projects' | 'briefing'

export default function App() {
  const [activePanel, setActivePanel] = useState<Panel>('chat')

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex flex-col h-screen bg-jarvis-bg-base overflow-hidden">
        <TopNav activePanel={activePanel} onPanelChange={setActivePanel} />
        <main className="relative flex-1 overflow-hidden">
          {activePanel === 'chat' && <ChatPanel />}
          {activePanel === 'brain' && <BrainPanel />}
          {activePanel === 'projects' && <ProjectsPanel />}
          {activePanel === 'briefing' && <BriefingPanel />}
        </main>
      </div>
    </QueryClientProvider>
  )
}
