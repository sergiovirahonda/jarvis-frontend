import { useEffect, useRef, useCallback, useMemo } from 'react'
import ForceGraph3D, { ForceGraphMethods } from 'react-force-graph-3d'
import * as THREE from 'three'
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
  conversation:        '#00FF88',
  web_search:          '#FFB800',
  manual_note:         '#7C5CFC',
  engineering_prompt:  '#FF3B30',
}

const PROJECT_PALETTE = [
  '#7C5CFC', '#00FF88', '#FFB800', '#FF3B30',
  '#00D4FF', '#FF6B6B', '#4ECDC4', '#A8E6CF',
]

interface GraphData {
  nodes: { id: string; name: string; color: string; val: number; original: GraphNode }[]
  links: { source: string; target: string; similarity: number }[]
}

export default function KnowledgeGraph({
  nodes,
  edges,
  onNodeClick,
  gestureEvent,
  isGestureMode,
}: Readonly<KnowledgeGraphProps>) {
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined)
  const baselineScaleRef = useRef<number | null>(null)
  const lastMovementTimeRef = useRef<number>(Date.now())
  const lastHandPosRef = useRef({ x: 0.5, y: 0.5 })

  // Build project color map
  const projectColorMap = useMemo(() => {
    const projectIds = [...new Set(nodes.map((n) => n.project_id).filter(Boolean))]
    const map = new Map<string, string>()
    projectIds.forEach((pid, i) => {
      if (pid) map.set(pid, PROJECT_PALETTE[i % PROJECT_PALETTE.length])
    })
    return map
  }, [nodes])

  // Build graph data
  const graphData = useMemo<GraphData>(() => ({
    nodes: nodes.map((n) => ({
      id: n.id,
      name: n.content.slice(0, 60),
      color: n.project_id
        ? projectColorMap.get(n.project_id) ?? SOURCE_COLORS[n.source] ?? '#7C5CFC'
        : SOURCE_COLORS[n.source] ?? '#7C5CFC',
      val: 1,
      original: n,
    })),
    links: edges.map((e) => ({
      source: e.source,
      target: e.target,
      similarity: e.similarity,
    })),
  }), [nodes, edges, projectColorMap])

  // Custom 3D node — glowing sphere with halo
  const nodeThreeObject = useCallback((node: any) => {
    const group = new THREE.Group()

    // Core sphere
    const sphereGeo = new THREE.SphereGeometry(4, 16, 16)
    const sphereMat = new THREE.MeshLambertMaterial({
      color: node.color,
      transparent: true,
      opacity: 0.9,
    })
    const sphere = new THREE.Mesh(sphereGeo, sphereMat)
    group.add(sphere)

    // Outer glow shell
    const glowGeo = new THREE.SphereGeometry(6, 16, 16)
    const glowMat = new THREE.MeshLambertMaterial({
      color: node.color,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide,
    })
    const glow = new THREE.Mesh(glowGeo, glowMat)
    group.add(glow)

    // Floating label
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'rgba(0,0,0,0)'
    ctx.fillRect(0, 0, 256, 64)
    ctx.font = '500 11px JetBrains Mono, monospace'
    ctx.fillStyle = '#6B6B8A'
    ctx.fillText(node.name.slice(0, 28) + (node.name.length > 28 ? '…' : ''), 8, 36)

    const texture = new THREE.CanvasTexture(canvas)
    const labelGeo = new THREE.PlaneGeometry(24, 6)
    const labelMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    })
    const label = new THREE.Mesh(labelGeo, labelMat)
    label.position.set(14, 0, 0)
    group.add(label)

    return group
  }, [])

  // Custom link appearance
  const linkColor = useCallback((link: any) => {
    const opacity = Math.round((0.2 + link.similarity * 0.4) * 255)
      .toString(16)
      .padStart(2, '0')
    return `#1E1E35${opacity}`
  }, [])

  const linkWidth = useCallback((link: any) => link.similarity * 1.5, [])

  // Node click handler
  const handleNodeClick = useCallback((node: any) => {
    onNodeClick(node.original)

    // Fly camera to clicked node
    const distance = 80
    const distRatio = 1 + distance / Math.hypot(node.x || 1, node.y || 1, node.z || 1)
    fgRef.current?.cameraPosition(
      {
        x: (node.x || 0) * distRatio,
        y: (node.y || 0) * distRatio,
        z: (node.z || 0) * distRatio,
      },
      node,
      1000
    )
  }, [onNodeClick])

  // Gesture handler
  useEffect(() => {
    if (!gestureEvent || !fgRef.current) return

    // Reset two-hand baseline when not zooming
    if (gestureEvent.gesture !== 'spread' && gestureEvent.gesture !== 'pinch') {
      baselineScaleRef.current = null
    }

    // Two-hand zoom — move camera closer/further
    if (gestureEvent.gesture === 'spread' || gestureEvent.gesture === 'pinch') {
      const camera = fgRef.current.camera()
      const currentDistance = Math.hypot(
        camera.position.x,
        camera.position.y,
        camera.position.z
      )
      if (baselineScaleRef.current === null) {
        baselineScaleRef.current = currentDistance
      }
      const targetDistance = baselineScaleRef.current / gestureEvent.zoom_ratio
      const clampedDistance = Math.max(50, Math.min(2000, targetDistance))
      const scale = clampedDistance / currentDistance
      camera.position.multiplyScalar(scale)
      camera.lookAt(0, 0, 0)
    }

    // One-hand track — orbit camera
    if (gestureEvent.gesture === 'track') {
      const dx = Math.abs(gestureEvent.hand_x - lastHandPosRef.current.x)
      const dy = Math.abs(gestureEvent.hand_y - lastHandPosRef.current.y)
      if (dx > 0.01 || dy > 0.01) {
        lastMovementTimeRef.current = Date.now()
        lastHandPosRef.current = { x: gestureEvent.hand_x, y: gestureEvent.hand_y }
      }

      // Map hand position to spherical camera orbit
      const camera = fgRef.current.camera()
      const radius = Math.hypot(camera.position.x, camera.position.y, camera.position.z)

      // hand_x: 0=left, 1=right → azimuth angle
      // hand_y: 0=top, 1=bottom → elevation angle
      const azimuth = gestureEvent.hand_x * Math.PI * 2.5
      const elevation = -(gestureEvent.hand_y - 0.5) * Math.PI * 1.2

      const x = radius * Math.cos(elevation) * Math.sin(azimuth)
      const y = radius * Math.sin(elevation)
      const z = radius * Math.cos(elevation) * Math.cos(azimuth)

      // Smooth interpolation
      camera.position.x += (x - camera.position.x) * 0.15
      camera.position.y += (y - camera.position.y) * 0.15
      camera.position.z += (z - camera.position.z) * 0.15
      camera.lookAt(0, 0, 0)
    }

    // Pinch select — find nearest node to hand position
    if (gestureEvent.gesture === 'select') {
      const timeSinceMove = Date.now() - lastMovementTimeRef.current
      if (timeSinceMove < 300) return

      // Project all nodes to screen space and find nearest to hand
      const camera = fgRef.current.camera()
      const renderer = fgRef.current.renderer()
      const canvas = renderer.domElement
      const w = canvas.clientWidth
      const h = canvas.clientHeight

      const handPixelX = (1 - gestureEvent.hand_x) * w
      const handPixelY = gestureEvent.hand_y * h

      let closest: GraphNode | null = null
      let minDist = Infinity

      graphData.nodes.forEach((n: any) => {
        if (!n.x || !n.y || !n.z) return
        const vec = new THREE.Vector3(n.x, n.y, n.z)
        vec.project(camera)
        const screenX = (vec.x + 1) / 2 * w
        const screenY = (-vec.y + 1) / 2 * h
        const dist = Math.hypot(screenX - handPixelX, screenY - handPixelY)
        if (dist < minDist) {
          minDist = dist
          closest = n.original
        }
      })

      if (closest && minDist < 80) {
        onNodeClick(closest)
      }
    }
  }, [gestureEvent])

  // Hand cursors overlay
  const showCursors = isGestureMode &&
    (gestureEvent?.gesture === 'track' || gestureEvent?.gesture === 'select')

  return (
    <div className="relative w-full h-full bg-jarvis-bg-base">
      <ForceGraph3D
        ref={fgRef}
        graphData={graphData}
        backgroundColor="#08080E"
        nodeThreeObject={nodeThreeObject}
        nodeThreeObjectExtend={false}
        linkColor={linkColor}
        linkWidth={linkWidth}
        linkOpacity={0.6}
        onNodeClick={handleNodeClick}
        nodeLabel={(node: any) => `
          <div style="
            background: #0E0E1A;
            border: 1px solid #1E1E35;
            border-radius: 8px;
            padding: 8px 12px;
            max-width: 280px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 11px;
            color: #E8E8F0;
            line-height: 1.5;
          ">
            <div style="color: ${node.color}; margin-bottom: 4px; font-size: 10px;">
              ${node.original?.source?.replace('_', ' ') ?? ''}
              ${node.original?.project_name ? '· ' + node.original.project_name : ''}
            </div>
            ${node.original?.content?.slice(0, 120) ?? ''}${(node.original?.content?.length ?? 0) > 120 ? '…' : ''}
          </div>
        `}
        enableNodeDrag={true}
        enableNavigationControls={true}
        showNavInfo={false}
      />

      {/* Hand cursors */}
      {showCursors && gestureEvent && (
        <>
          <div
            className="absolute w-8 h-8 pointer-events-none transition-all duration-75"
            style={{
              left: `${gestureEvent.left_x * 100}%`,
              top: `${gestureEvent.left_y * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div className="w-full h-full rounded-full border-2 border-jarvis-accent bg-jarvis-accent/20 animate-pulse" />
          </div>
          <div
            className="absolute w-8 h-8 pointer-events-none transition-all duration-75"
            style={{
              left: `${gestureEvent.right_x * 100}%`,
              top: `${gestureEvent.right_y * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div className="w-full h-full rounded-full border-2 border-jarvis-green bg-jarvis-green/20 animate-pulse" />
          </div>
        </>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1.5 z-10">
        {Object.entries(SOURCE_COLORS).map(([source, color]) => (
          <div key={source} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-xs font-mono text-jarvis-text-dim">
              {source.replace('_', ' ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
