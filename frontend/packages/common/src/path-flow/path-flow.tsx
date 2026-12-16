import { ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Box } from '@chakra-ui/react'
import { PathNode } from './components/path-node'
import { usePathWalk } from './hooks/use-path-walk'
import type { PathGraph } from './path-graph'
import { lightPath } from './utils/light-path'

const NODE_TYPES = { path: PathNode }

/**
 * A path drawn as a flow and walked in a loop, one stop at a time, down
 * each of its ways in turn. Something to watch, not to work: it cannot be
 * dragged, zoomed or scrolled.
 */
interface PathFlowProps {
  graph: PathGraph
  /** Told when every way down the path has been walked once. */
  onPlayEnd?: () => void
}

export function PathFlow({ graph, onPlayEnd }: PathFlowProps) {
  const { nodes, edges } = lightPath(graph, usePathWalk(graph, onPlayEnd))
  return (
    <Box position="absolute" inset={0} aria-hidden>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        fitView
        // Under full size, so the flow sits back in its panel, and small enough to fit a narrow one whole.
        fitViewOptions={{ padding: 0.04, minZoom: 0.4, maxZoom: 0.85 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
        style={{ background: 'transparent' }}
      />
    </Box>
  )
}
