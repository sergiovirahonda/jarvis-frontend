import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  LayoutList,
  Network,
  SlidersHorizontal,
  Hand
} from 'lucide-react'
import {
  listKnowledge,
  searchKnowledge,
  deleteKnowledgeNode,
  getKnowledgeGraph,
  GraphNode,
  KnowledgeGraphData
} from '@renderer/infrastructure/api/knowledgeApi'
import { listProjects } from '@renderer/infrastructure/api/projectsApi'
import { KnowledgeNode } from '@renderer/domain/knowledge'
import { Project } from '@renderer/domain/project'
import KnowledgeGraph from '../components/KnowledgeGraph'
import { GestureWebSocket, GestureEvent } from '@renderer/infrastructure/ws/gestureWs'
import { useGestureStore } from '@renderer/application/stores/gestureStore'

const SOURCE_LABELS: Record<string, string> = {
  conversation: 'Conversation',
  web_search: 'Web search',
  manual_note: 'Note',
  engineering_prompt: 'Engineering'
}

const SOURCE_COLORS: Record<string, string> = {
  conversation: 'text-jarvis-green border-jarvis-green/30 bg-jarvis-green/10',
  web_search: 'text-jarvis-amber border-jarvis-amber/30 bg-jarvis-amber/10',
  manual_note: 'text-jarvis-accent border-jarvis-accent/30 bg-jarvis-accent/10',
  engineering_prompt: 'text-jarvis-red border-jarvis-red/30 bg-jarvis-red/10'
}

export default function BrainPanel() {
  const qc = useQueryClient()
  const [query, setQuery] = useState('')
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [selectedSource, setSelectedSource] = useState<string>('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [isSearchMode, setIsSearchMode] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list')
  const [similarityThreshold, setSimilarityThreshold] = useState(0.55)
  const [selectedGraphNode, setSelectedGraphNode] = useState<GraphNode | null>(null)
  const {
    isGestureMode,
    setGestureMode,
    setConnected: setGestureConnected,
    updateGesture
  } = useGestureStore()
  const gestureWsRef = useRef<GestureWebSocket | null>(null)
  const [latestGestureEvent, setLatestGestureEvent] = useState<GestureEvent | null>(null)

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: listProjects
  })

  const { data: nodes = [], isLoading } = useQuery<KnowledgeNode[]>({
    queryKey: ['knowledge', selectedProject],
    queryFn: () =>
      listKnowledge({
        project_id: selectedProject || undefined,
        limit: 50
      }),
    enabled: !isSearchMode
  })

  const { data: graphData, isLoading: isGraphLoading } = useQuery<KnowledgeGraphData>({
    queryKey: ['knowledge-graph', similarityThreshold],
    queryFn: () => getKnowledgeGraph({
      limit: 100,
      similarity_threshold: similarityThreshold,
      edges_per_node: 3
    }),
    enabled: viewMode === 'graph'
  })

  const {
    data: searchResults = [],
    isPending: isSearching,
    mutate: runSearch,
    reset: resetSearch
  } = useMutation<KnowledgeNode[], Error, string>({
    mutationFn: (q) =>
      searchKnowledge({
        query: q,
        project_name: selectedProject || undefined,
        limit: 20
      })
  })

  const deleteMutation = useMutation({
    mutationFn: deleteKnowledgeNode,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['knowledge'] })
    }
  })

  useEffect(() => {
    const ws = new GestureWebSocket(
      (msg) => {
        if (msg.type === 'status') {
          setGestureMode(msg.message === 'gesture_on')
        }
        if (msg.type === 'gesture') {
          updateGesture(msg.gesture, {
            hand_x: msg.hand_x,
            hand_y: msg.hand_y,
            left_x: msg.left_x,
            left_y: msg.left_y,
            right_x: msg.right_x,
            right_y: msg.right_y
          })
          setLatestGestureEvent(msg)
        }
      },
      (connected) => setGestureConnected(connected)
    )
    gestureWsRef.current = ws
    ws.connect()
    return () => ws.disconnect()
  }, [setGestureConnected, setGestureMode, updateGesture])

  const handleSearch = () => {
    if (!query.trim()) {
      setIsSearchMode(false)
      resetSearch()
      return
    }
    setIsSearchMode(true)
    runSearch(query.trim())
  }

  const handleClearSearch = () => {
    setQuery('')
    setIsSearchMode(false)
    resetSearch()
  }

  const displayedNodes = isSearchMode ? searchResults : nodes
  const filteredNodes = selectedSource
    ? displayedNodes.filter((n) => n.source === selectedSource)
    : displayedNodes

  const loading = isLoading || isSearching
  let statsText = `${filteredNodes.length} nodes`
  if (loading) {
    statsText = 'Loading...'
  } else if (isSearchMode) {
    statsText = `${filteredNodes.length} semantic results for "${query}"`
  }

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedGraphNode(node)
  }, [])

  return (
    <div className="h-full flex flex-col bg-jarvis-bg-base">
      <div className="shrink-0 px-6 py-4 border-b border-jarvis-bg-border bg-jarvis-bg-surface">
        <div className="flex items-center gap-3 max-w-5xl mx-auto">
          <div className="flex items-center gap-1 bg-jarvis-bg-elevated rounded-xl p-1 shrink-0">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                viewMode === 'list'
                  ? 'bg-jarvis-accent text-white'
                  : 'text-jarvis-text-dim hover:text-jarvis-text'
              }`}
            >
              <LayoutList size={13} />
              List
            </button>
            <button
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                viewMode === 'graph'
                  ? 'bg-jarvis-accent text-white'
                  : 'text-jarvis-text-dim hover:text-jarvis-text'
              }`}
            >
              <Network size={13} />
              Graph
            </button>
          </div>
          <button
            onClick={() => gestureWsRef.current?.toggle()}
            title={isGestureMode ? 'Disable gesture control' : 'Enable gesture control'}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono
              border transition-all duration-150 shrink-0
              ${isGestureMode
                ? 'border-jarvis-accent bg-jarvis-accent/20 text-jarvis-accent animate-pulse'
                : 'border-jarvis-bg-border text-jarvis-text-dim hover:border-jarvis-accent/50 hover:text-jarvis-text'
              }
            `}
          >
            <Hand size={13} />
            {isGestureMode ? 'Gestures ON' : 'Gestures'}
          </button>

          {viewMode === 'list' && (
            <>
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-jarvis-text-dim" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Semantic search your knowledge..."
                  className="w-full bg-jarvis-bg-elevated border border-jarvis-bg-border rounded-xl pl-9 pr-4 py-2.5 text-jarvis-text text-sm placeholder:text-jarvis-text-dim focus:outline-none focus:border-jarvis-accent transition-colors"
                />
                {isSearchMode && (
                  <button onClick={handleClearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-jarvis-text-dim hover:text-jarvis-text">
                    <X size={14} />
                  </button>
                )}
              </div>
              <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="bg-jarvis-bg-elevated border border-jarvis-bg-border rounded-xl px-3 py-2.5 text-jarvis-text text-sm focus:outline-none focus:border-jarvis-accent transition-colors min-w-[160px]">
                <option value="">All projects</option>
                {projects.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
              <select value={selectedSource} onChange={(e) => setSelectedSource(e.target.value)} className="bg-jarvis-bg-elevated border border-jarvis-bg-border rounded-xl px-3 py-2.5 text-jarvis-text text-sm focus:outline-none focus:border-jarvis-accent transition-colors min-w-[140px]">
                <option value="">All sources</option>
                {Object.entries(SOURCE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </>
          )}

          {viewMode === 'graph' && (
            <div className="flex items-center gap-3 flex-1">
              <SlidersHorizontal size={14} className="text-jarvis-text-dim shrink-0" />
              <span className="text-xs font-mono text-jarvis-text-dim shrink-0">
                Min similarity
              </span>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(Number.parseFloat(e.target.value))}
                className="flex-1 accent-jarvis-accent"
              />
              <span className="text-xs font-mono text-jarvis-accent shrink-0 min-w-[3rem] text-right">
                {similarityThreshold.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {viewMode === 'list' && (
          <div className="flex items-center gap-4 mt-2 max-w-5xl mx-auto">
            <span className="text-xs text-jarvis-text-dim font-mono">{statsText}</span>
            {isSearchMode && (
              <span className="text-xs text-jarvis-accent font-mono">
                ● semantic search
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {viewMode === 'list' && (
          <div className="h-full overflow-y-auto px-6 py-6">
            {loading && (
              <div className="flex items-center justify-center h-full text-jarvis-text-dim text-sm font-mono">
                Loading knowledge...
              </div>
            )}
            {!loading && filteredNodes.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-jarvis-text-dim">
                <span className="text-sm font-mono">
                  {isSearchMode ? 'No results found.' : 'No knowledge nodes yet.'}
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 max-w-5xl mx-auto">
              {filteredNodes.map((node) => (
                <KnowledgeCard
                  key={node.id}
                  node={node}
                  isExpanded={expandedId === node.id}
                  onToggle={() => setExpandedId(expandedId === node.id ? null : node.id)}
                  onDelete={() => deleteMutation.mutate(node.id)}
                  projects={projects}
                />
              ))}
            </div>
          </div>
        )}

        {viewMode === 'graph' && (
          <div className="h-full relative">
            {isGraphLoading && (
              <div className="absolute inset-0 flex items-center justify-center text-jarvis-text-dim font-mono text-sm">
                Computing graph...
              </div>
            )}
            {!isGraphLoading && graphData && (
              <KnowledgeGraph
                nodes={graphData.nodes}
                edges={graphData.edges}
                onNodeClick={handleNodeClick}
                gestureEvent={latestGestureEvent}
                isGestureMode={isGestureMode}
              />
            )}
            {selectedGraphNode && (
              <div className="absolute top-4 right-4 w-72 bg-jarvis-bg-elevated border border-jarvis-bg-border rounded-xl p-4 shadow-lg">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs font-mono text-jarvis-accent">
                    {selectedGraphNode.source.replace('_', ' ')}
                    {selectedGraphNode.project_name && (
                      <span className="text-jarvis-text-dim ml-1">
                        · {selectedGraphNode.project_name}
                      </span>
                    )}
                  </span>
                  <button
                    onClick={() => setSelectedGraphNode(null)}
                    className="text-jarvis-text-dim hover:text-jarvis-text"
                  >
                    <X size={13} />
                  </button>
                </div>
                <p className="text-jarvis-text text-xs leading-relaxed">
                  {selectedGraphNode.content}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface KnowledgeCardProps {
  node: KnowledgeNode
  isExpanded: boolean
  onToggle: () => void
  onDelete: () => void
  projects: Project[]
}

function KnowledgeCard({
  node,
  isExpanded,
  onToggle,
  onDelete,
  projects
}: Readonly<KnowledgeCardProps>) {
  const sourceColor = SOURCE_COLORS[node.source] ?? SOURCE_COLORS.manual_note
  const sourceLabel = SOURCE_LABELS[node.source] ?? node.source
  const project = projects.find((p) => p.id === node.project_id)
  const preview = node.content.slice(0, 140)
  const hasMore = node.content.length > 140
  const date = new Date(node.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

  return (
    <div
      className="
      group relative bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl
      hover:border-jarvis-accent/30 transition-all duration-150
      overflow-hidden
    "
    >
      <button
        type="button"
        className="flex w-full items-start gap-3 px-4 py-3 pr-16 cursor-pointer text-left"
        onClick={onToggle}
      >
        <span
          className={`
          shrink-0 mt-0.5 px-2 py-0.5 rounded-full text-xs font-mono
          border ${sourceColor}
        `}
        >
          {sourceLabel}
        </span>

        <p className="flex-1 text-jarvis-text text-sm leading-relaxed line-clamp-2">
          {isExpanded ? node.content : preview}
          {!isExpanded && hasMore && (
            <span className="text-jarvis-text-dim"> ...</span>
          )}
        </p>

      </button>

      <div className="absolute right-3 top-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 rounded-lg hover:bg-jarvis-red/20 text-jarvis-text-dim hover:text-jarvis-red transition-colors"
        >
          <Trash2 size={13} />
        </button>
        {hasMore && (
          isExpanded
            ? <ChevronUp size={14} className="text-jarvis-text-dim" />
            : <ChevronDown size={14} className="text-jarvis-text-dim" />
        )}
      </div>

      {isExpanded && (
        <div className="px-4 pb-3 border-t border-jarvis-bg-border">
          <p className="text-jarvis-text text-sm leading-relaxed whitespace-pre-wrap pt-3">
            {node.content}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between px-4 py-2 border-t border-jarvis-bg-border/50">
        <span className="text-xs text-jarvis-text-dim font-mono">{date}</span>
        {project && (
          <span className="text-xs text-jarvis-accent/70 font-mono">
            {project.name}
          </span>
        )}
      </div>
    </div>
  )
}
