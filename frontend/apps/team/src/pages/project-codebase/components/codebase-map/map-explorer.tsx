import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Background,
  BackgroundVariant,
  ControlButton,
  Controls,
  ReactFlow,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react'
import { LayoutGrid } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { useCodebaseTree } from '../../hooks/use-codebase-tree'
import { useLevelLayout } from '../../hooks/use-level-layout'
import type { MapState } from '../../hooks/use-map-state'
import type { CodebaseGraph } from '@/api/hooks/projects'
import { nodeTypes, type EntryNodeData, type HubNodeData } from './map-nodes'

interface Props {
  graph: CodebaseGraph | undefined
  nav: MapState
  selected: string | null
  activePath: string | null
  onSelect: (path: string | null) => void
  onHover: (path: string | null) => void
  onOpenFile: (path: string) => void
}

/** React Flow measures a node to place it, and until it has, a node
 *  positioned by its centre is off by half its size. These are the
 *  rough sizes the ring is laid out against. */
const HUB = { w: 150, h: 150 }
const ENTRY = { w: 130, h: 42 }

/** Drawn when nothing is in focus. Every link at once, on a ring of
 *  twenty folders, is a hundred curves through the middle and the
 *  honest reading of it is "complicated" — which is what this view
 *  exists to replace. The heaviest are the architecture; the rest
 *  appear when you point at the thing they belong to. */
const RESTING_LINKS = 8

/** How far the pointer may travel before a press counts as a drag
 *  rather than a click. Zero would make every slightly unsteady click
 *  on a folder a one-pixel drag instead of the thing the whole view is
 *  built on. */
const DRAG_THRESHOLD = 4

/** How long the pane has to hold still before the map re-frames
 *  itself. Long enough that dragging the panel's edge does not re-fit
 *  on every pointer move, short enough to feel like a consequence of
 *  letting go. */
const SETTLE_MS = 160

/**
 * One folder at a time, and the way in and out of it.
 *
 * The whole view is a single level: the folder you are in at the
 * centre, what it contains around it, and the imports between those
 * things drawn across the middle. Clicking a folder makes it the new
 * centre and the ring becomes its contents, which is the one gesture
 * the whole thing is built on.
 *
 * React Flow rather than hand-rolled SVG, for two reasons that both
 * turned out to matter. Its nodes are ordinary React, so a folder can
 * be a card built from the kit instead of a circle with text beside
 * it. And `fitView` animates the viewport, which is what makes going
 * into a folder feel like going somewhere rather than like a list
 * being replaced.
 */
export function MapExplorer({ graph, nav, selected, activePath, onSelect, onHover, onOpenFile }: Props) {
  const level = useCodebaseTree(graph, nav.path)
  const layout = useLevelLayout(level)
  const { fitView } = useReactFlow()

  // Positions live in state so a drag survives the next render. The
  // fan is where everything starts, not where it has to stay: reading
  // a graph often means pulling one thing out of a crowd to see what
  // it touches, and a layout that snaps back the moment you let go
  // refuses the one gesture that makes a picture yours.
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])

  const arrangement: Node[] = useMemo(() => {
    const hub: Node<HubNodeData> = {
      id: '__hub__',
      type: 'hub',
      position: {
        x: layout.hub.x - HUB.w / 2,
        y: layout.hub.y - HUB.h / 2,
      },
      data: {
        name: nav.path ? nav.path.split('/').pop()! : 'This repository',
        fileCount: level.fileCount,
        incoming: level.incoming,
        outgoing: level.outgoing,
        canGoUp: nav.canGoUp,
      },
      selectable: false,
    }

    const ring: Node<EntryNodeData>[] = layout.entries.map((entry) => ({
      id: entry.path,
      type: entry.kind,
      position: { x: entry.x - ENTRY.w / 2, y: entry.y - ENTRY.h / 2 },
      data: { entry, isOpenInReader: entry.path === activePath },
    }))

    return [hub, ...ring]
    // Deliberately not keyed on `selected` or `activePath`: those
    // change while somebody is looking around, and rebuilding the
    // arrangement would throw away wherever they had dragged things.
    // The effect below carries them across instead.
  }, [layout, level, nav.path, nav.canGoUp, activePath])

  // A new folder is a new arrangement, so the fan is laid out afresh.
  useEffect(() => {
    setNodes(arrangement)
  }, [arrangement, setNodes])

  // Selection is painted onto whatever positions are current, rather
  // than rebuilt with them, so choosing a file never moves anything.
  useEffect(() => {
    setNodes((current) =>
      current.map((node) =>
        node.selected === (node.id === selected) ? node : { ...node, selected: node.id === selected },
      ),
    )
  }, [selected, setNodes])

  const tidyUp = useCallback(() => {
    setNodes(arrangement)
    fitView({ duration: 320, padding: 0.18 })
  }, [arrangement, setNodes, fitView])

  const edges: Edge[] = useMemo(() => {
    const focused = selected
    const shown = focused
      ? // Everything touching the file or folder in focus, however
        // slight: the question "what does this one talk to" wants all
        // of the answer.
        layout.links.filter((link) => link.source === focused || link.target === focused)
      : layout.links.slice(0, RESTING_LINKS)

    // Every child hangs off the way in. Without these the hub is a
    // circle floating beside an arc, and "entry point to this region"
    // is a claim the picture does not make.
    const fromHub: Edge[] = layout.entries.map((entry) => ({
      id: `__hub__->${entry.path}`,
      source: '__hub__',
      target: entry.path,
      type: 'straight',
      selectable: false,
      focusable: false,
      style: {
        strokeWidth: 1,
        stroke: 'var(--chakra-colors-border)',
        // Recessive. These say what contains what, which is already
        // obvious from the shape; the sibling links are the ones
        // carrying something you could not otherwise see.
        opacity: 0.45,
      },
    }))

    return fromHub.concat(
      shown.map((link) => ({
        id: `${link.source}->${link.target}`,
        source: link.source,
        target: link.target,
        // Straight, because the handles sit at the centre of each card
        // and a ring wants chords rather than routed pipes.
        type: 'straight',
        // Lit only when one end is the file being looked at, so the
        // ring is legible at rest and the answer to "what does this
        // one touch" is one hover away.
        animated: link.source === selected || link.target === selected,
        label: link.weight > 1 ? String(link.weight) : undefined,
        style: {
          strokeWidth: link.width,
          stroke:
            link.source === selected || link.target === selected
              ? 'var(--chakra-colors-accent)'
              : 'var(--chakra-colors-border)',
        },
        labelStyle: {
          fill: 'var(--chakra-colors-ink-faint)',
          fontSize: 10,
        },
        labelBgStyle: { fill: 'var(--chakra-colors-surface-canvas)' },
      })),
    )
  }, [layout, selected])

  // Every move re-frames the new level. `nav.step` rather than the
  // path, so going back to a folder you have already seen still gets
  // the transition — otherwise returning somewhere feels like nothing
  // happened.
  useEffect(() => {
    const timer = window.setTimeout(() => fitView({ duration: 420, padding: 0.18 }), 0)
    return () => window.clearTimeout(timer)
  }, [fitView, nav.step, layout])

  // The pane changes width whenever the panel beside it is dragged,
  // and React Flow keeps its transform when that happens — so half the
  // fan slides out of sight and stays there. Re-framing on resize is
  // what makes widening the reader cost nothing.
  const frame = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = frame.current
    if (!node || typeof ResizeObserver === 'undefined') return undefined

    let settle: number | undefined
    let previous = node.getBoundingClientRect().width
    const observer = new ResizeObserver(() => {
      const width = node.getBoundingClientRect().width
      // Width only. A panel that grows taller has not moved anything
      // sideways, and re-fitting on every height change would fight
      // the browser chrome appearing and disappearing on a phone.
      if (Math.abs(width - previous) < 1) return
      previous = width
      window.clearTimeout(settle)
      settle = window.setTimeout(() => fitView({ duration: 240, padding: 0.18 }), SETTLE_MS)
    })
    observer.observe(node)
    return () => {
      window.clearTimeout(settle)
      observer.disconnect()
    }
  }, [fitView])

  const onNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      if (node.id === '__hub__') {
        if (nav.canGoUp) nav.up()
        return
      }
      const entry = layout.byPath.get(node.id)
      if (!entry) return
      // A folder is a door and a file is a thing to look at, so one
      // click does the obvious thing for each rather than the same
      // thing for both.
      if (entry.kind === 'folder') {
        // `enter` drops the selection itself, in the same write that
        // moves the folder. Clearing it again here is a second write
        // in the same tick, and the second one computes from the
        // params as they were before the first — so it puts back a URL
        // with no folder in it and the move is undone.
        nav.enter(entry.path)
        return
      }
      onSelect(entry.path)
    },
    [layout, nav, onSelect],
  )

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      const entry = layout.byPath.get(node.id)
      if (entry?.kind === 'file') onOpenFile(entry.path)
    },
    [layout, onOpenFile],
  )

  return (
    <Box
      ref={frame}
      w="100%"
      h="100%"
      sx={{
        '.react-flow__node': { cursor: 'pointer' },
        '.react-flow__attribution': { display: 'none' },
        '.react-flow__controls-button': {
          background: 'var(--chakra-colors-surface-paper)',
          borderColor: 'var(--chakra-colors-border)',
          fill: 'var(--chakra-colors-ink-muted)',
        },
        '.react-flow__edge-path': { transition: 'stroke 160ms ease' },
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeMouseEnter={(_event, node) => onHover(node.id)}
        onNodeMouseLeave={() => onHover(null)}
        onPaneClick={() => onSelect(null)}
        // The fan is a starting arrangement, not a constraint. There
        // is still nothing to wire up by hand, so connecting stays off.
        nodesConnectable={false}
        nodeDragThreshold={DRAG_THRESHOLD}
        elementsSelectable
        fitView
        minZoom={0.4}
        maxZoom={2.2}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--chakra-colors-border)" />
        <Controls showInteractive={false} position="bottom-left">
          {/* Dragging has to be undoable in place. Without this the way
              back from a tangle is to leave the folder and come back,
              which is a long way round for "put that back". */}
          <ControlButton onClick={tidyUp} title="Tidy the layout back up">
            <LayoutGrid aria-hidden />
          </ControlButton>
        </Controls>
      </ReactFlow>
    </Box>
  )
}
