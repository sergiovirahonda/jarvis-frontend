import React, { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { GraphNode, GraphEdge } from '@renderer/infrastructure/api/knowledgeApi'
import { GestureEvent } from '@renderer/infrastructure/ws/gestureWs'

interface KnowledgeGraphProps {
  nodes: GraphNode[]
  edges: GraphEdge[]
  onNodeClick: (node: GraphNode) => void
  gestureEvent?: GestureEvent | null
  isGestureMode?: boolean
}

const SOURCE_COLORS: Record<string, string> = {
  conversation: '#00FF88',
  web_search: '#FFB800',
  manual_note: '#7C5CFC',
  engineering_prompt: '#FF3B30'
}

const PROJECT_PALETTE = [
  '#7C5CFC', '#00FF88', '#FFB800', '#FF3B30',
  '#00D4FF', '#FF6B6B', '#4ECDC4', '#A8E6CF'
]

interface D3Node extends d3.SimulationNodeDatum {
  id: string
  content: string
  source: string
  project_id: string | null
  project_name: string | null
}

interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  similarity: number
}

export default function KnowledgeGraph({
  nodes,
  edges,
  onNodeClick,
  gestureEvent,
  isGestureMode
}: Readonly<KnowledgeGraphProps>) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const zoomTransformRef = useRef({ k: 1, x: 0, y: 0 })
  const d3NodesRef = useRef<D3Node[]>([])
  const lastMovementTimeRef = useRef<number>(Date.now())
  const lastHandPosRef = useRef({ x: 0.5, y: 0.5 })
  const [tooltip, setTooltip] = useState<{
    x: number
    y: number
    node: GraphNode
  } | null>(null)

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return

    const container = containerRef.current
    const width = container.clientWidth
    const height = container.clientHeight

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3
      .select(svgRef.current)
      .attr('width', width)
      .attr('height', height)

    const g = svg.append('g')
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform)
        zoomTransformRef.current = {
          k: event.transform.k,
          x: event.transform.x,
          y: event.transform.y
        }
      })
    svg.call(zoom as any)
    zoomRef.current = zoom

    const projectIds = [...new Set(nodes.map((n) => n.project_id).filter(Boolean))]
    const projectColorMap = new Map<string, string>()
    projectIds.forEach((pid, i) => {
      if (pid) projectColorMap.set(pid, PROJECT_PALETTE[i % PROJECT_PALETTE.length])
    })

    d3NodesRef.current = nodes.map((n) => ({ ...n }))
    const d3Nodes = d3NodesRef.current
    const nodeById = new Map(d3Nodes.map((n) => [n.id, n]))
    const d3Links = edges.reduce<D3Link[]>((acc, e) => {
      const source = nodeById.get(e.source)
      const target = nodeById.get(e.target)
      if (!source || !target) return acc
      acc.push({
        source,
        target,
        similarity: e.similarity
      })
      return acc
    }, [])

    const simulation = d3
      .forceSimulation<D3Node>(d3Nodes)
      .force(
        'link',
        d3.forceLink<D3Node, D3Link>(d3Links)
          .id((d) => d.id)
          .distance((d) => 120 - d.similarity * 60)
          .strength(0.6)
      )
      .force('charge', d3.forceManyBody().strength(-180))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(28))

    const link = g
      .append('g')
      .selectAll('line')
      .data(d3Links)
      .join('line')
      .attr('stroke', '#1E1E35')
      .attr('stroke-width', (d) => d.similarity * 2.5)
      .attr('stroke-opacity', (d) => 0.3 + d.similarity * 0.4)

    const node = g
      .append('g')
      .selectAll('g')
      .data(d3Nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .call(
        d3.drag<SVGGElement, D3Node>()
          .on('start', (event, d) => {
            // Don't restart simulation — nodes lock after 'end' event fires
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            if (d.fx !== undefined && d.fy !== undefined) return
            d.fx = null
            d.fy = null
          }) as any
      )

    node
      .append('circle')
      .attr('r', 14)
      .attr('fill', (d) =>
        d.project_id
          ? projectColorMap.get(d.project_id) ?? SOURCE_COLORS[d.source] ?? '#7C5CFC'
          : SOURCE_COLORS[d.source] ?? '#7C5CFC'
      )
      .attr('fill-opacity', 0.15)
      .attr('stroke', (d) =>
        d.project_id
          ? projectColorMap.get(d.project_id) ?? SOURCE_COLORS[d.source] ?? '#7C5CFC'
          : SOURCE_COLORS[d.source] ?? '#7C5CFC'
      )
      .attr('stroke-width', 1.5)

    node
      .append('circle')
      .attr('r', 4)
      .attr('fill', (d) => SOURCE_COLORS[d.source] ?? '#7C5CFC')
      .attr('fill-opacity', 0.9)

    node
      .append('text')
      .text((d) => d.content.slice(0, 24) + (d.content.length > 24 ? '…' : ''))
      .attr('x', 18)
      .attr('y', 4)
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', '#6B6B8A')
      .attr('pointer-events', 'none')

    node
      .on('mouseenter', function (event, d) {
        d3.select(this).select('circle').attr('fill-opacity', 0.35)
        const containerRect = containerRef.current?.getBoundingClientRect()
        const original = nodes.find((n) => n.id === d.id)
        if (!containerRect || !original) return
        setTooltip({
          x: event.clientX - containerRect.left,
          y: event.clientY - containerRect.top,
          node: original
        })
      })
      .on('mouseleave', function () {
        d3.select(this).select('circle').attr('fill-opacity', 0.15)
        setTooltip(null)
      })
      .on('click', (_, d) => {
        const original = nodes.find((n) => n.id === d.id)
        if (original) onNodeClick(original)
      })

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as D3Node).x ?? 0)
        .attr('y1', (d) => (d.source as D3Node).y ?? 0)
        .attr('x2', (d) => (d.target as D3Node).x ?? 0)
        .attr('y2', (d) => (d.target as D3Node).y ?? 0)

      node.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })

    simulation.on('end', () => {
      d3NodesRef.current.forEach((node) => {
        node.fx = node.x
        node.fy = node.y
      })
    })

    return () => {
      simulation.stop()
    }
  }, [nodes, edges])

  useEffect(() => {
    if (!gestureEvent || !svgRef.current || !zoomRef.current) return
    const svg = d3.select(svgRef.current)
    const zoom = zoomRef.current
    const container = containerRef.current
    if (!container) return

    const w = container.clientWidth
    const h = container.clientHeight
    const t = zoomTransformRef.current

    // Two-hand zoom
    if (gestureEvent.gesture === 'spread') {
      const scaleFactor = 1 + gestureEvent.magnitude * 0.05
      svg.call(zoom.scaleBy as any, scaleFactor)
    }

    if (gestureEvent.gesture === 'pinch') {
      const scaleFactor = 1 - gestureEvent.magnitude * 0.05
      svg.call(zoom.scaleBy as any, Math.max(scaleFactor, 0.1))
    }

    // One-hand pan
    if (gestureEvent.gesture === 'track') {
      const dx = Math.abs(gestureEvent.hand_x - lastHandPosRef.current.x)
      const dy = Math.abs(gestureEvent.hand_y - lastHandPosRef.current.y)
      if (dx > 0.01 || dy > 0.01) {
        lastMovementTimeRef.current = Date.now()
        lastHandPosRef.current = { x: gestureEvent.hand_x, y: gestureEvent.hand_y }
      }

      const handPixelX = (1 - gestureEvent.hand_x) * w
      const handPixelY = (1 - gestureEvent.hand_y) * h

      const targetTranslateX = w / 2 - handPixelX * t.k
      const targetTranslateY = h / 2 - handPixelY * t.k

      const newX = t.x + (targetTranslateX - t.x) * 0.12
      const newY = t.y + (targetTranslateY - t.y) * 0.12

      const newTransform = d3.zoomIdentity
        .translate(newX, newY)
        .scale(t.k)

      svg.call(zoom.transform as any, newTransform)
      zoomTransformRef.current = { k: t.k, x: newX, y: newY }
    }

    // Pinch select
    if (gestureEvent.gesture === 'select') {
      const timeSinceMove = Date.now() - lastMovementTimeRef.current
      if (timeSinceMove < 300) return

      const handPixelX = (1 - gestureEvent.hand_x) * w
      const handPixelY = gestureEvent.hand_y * h
      const graphX = (handPixelX - t.x) / t.k
      const graphY = (handPixelY - t.y) / t.k

      let closest: GraphNode | null = null
      let minDist = Infinity
      d3NodesRef.current.forEach((n) => {
        if (n.x == null || n.y == null) return
        const dist = Math.hypot(n.x - graphX, n.y - graphY)
        if (dist < minDist) {
          minDist = dist
          closest = nodes.find((orig) => orig.id === n.id) ?? null
        }
      })
      if (closest && minDist < 80) {
        onNodeClick(closest)
      }
    }
  }, [gestureEvent])

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <svg ref={svgRef} className="w-full h-full" />

      {tooltip && (
        <div
          className="
            absolute z-10 max-w-xs px-3 py-2 rounded-xl
            bg-jarvis-bg-elevated border border-jarvis-bg-border
            text-jarvis-text text-xs leading-relaxed
            pointer-events-none shadow-lg
          "
          style={{
            left: Math.min(tooltip.x + 16, (containerRef.current?.clientWidth ?? 500) - 240),
            top: Math.max(tooltip.y - 40, 8)
          }}
        >
          <div className="font-mono text-jarvis-accent text-xs mb-1">
            {SOURCE_COLORS[tooltip.node.source] ? tooltip.node.source.replace('_', ' ') : 'node'}
            {tooltip.node.project_name && (
              <span className="text-jarvis-text-dim ml-2">· {tooltip.node.project_name}</span>
            )}
          </div>
          {tooltip.node.content.slice(0, 160)}
          {tooltip.node.content.length > 160 && '…'}
        </div>
      )}

      {isGestureMode && (gestureEvent?.gesture === 'track' || gestureEvent?.gesture === 'select') && (
        <>
          <div
            className="absolute w-8 h-8 pointer-events-none transition-all duration-75"
            style={{
              left: `${gestureEvent ? gestureEvent.left_x * 100 : 50}%`,
              top: `${gestureEvent ? gestureEvent.left_y * 100 : 50}%`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div className="w-full h-full rounded-full border-2 border-jarvis-accent bg-jarvis-accent/20 animate-pulse" />
          </div>
          <div
            className="absolute w-8 h-8 pointer-events-none transition-all duration-75"
            style={{
              left: `${gestureEvent ? gestureEvent.right_x * 100 : 50}%`,
              top: `${gestureEvent ? gestureEvent.right_y * 100 : 50}%`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div className="w-full h-full rounded-full border-2 border-jarvis-green bg-jarvis-green/20 animate-pulse" />
          </div>
        </>
      )}

      <div className="absolute bottom-4 left-4 flex flex-col gap-1.5">
        {Object.entries(SOURCE_COLORS).map(([source, color]) => (
          <div key={source} className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs font-mono text-jarvis-text-dim">
              {source.replace('_', ' ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
