import { memo } from 'react'
import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Box } from '@chakra-ui/react'
import type { Task } from '@blacksmith/api'
import type { FlowColumn } from '../../utils'
import { useFlowMap } from '../hooks/use-flow-map'
import { FIT_VIEW, FLOW_MAP_STYLES } from '../utils'
import { FitOnResize } from './fit-on-resize'
import { FlowEdge } from './flow-edge'
import { StageNode } from './stage-node'
import { StagePanel } from './stage-panel'

const NODE_TYPES = { stage: StageNode }
const EDGE_TYPES = { flow: FlowEdge }
const EDGE_DEFAULTS = {
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--chakra-colors-ink-faint)' },
}
const PRO_OPTIONS = { hideAttribution: true }
const CANVAS_STYLE = { background: 'transparent' }

interface FlowMapViewProps {
  projectId: string
  columns: FlowColumn[]
  onTaskClick: (task: Task) => void
}

/** The board as the flow it is, filling the page under its head: the stages along their path and the ways back, each
 *  with its tickets, the edges lit while a move's actions run and the tickets drawn moving down them. It pans and
 *  zooms, with buttons for both; a stage opens with a click to list every ticket in it. */
export const FlowMapView = memo(function FlowMapView({ projectId, columns, onTaskClick }: FlowMapViewProps) {
  const map = useFlowMap({ projectId, columns, onOpen: onTaskClick })
  return (
    <Box
      position="relative"
      flex={1}
      minH="460px"
      borderWidth="1px"
      borderColor="border"
      borderRadius="lg"
      overflow="hidden"
      sx={FLOW_MAP_STYLES}
    >
      {/* Over the whole box: the box grows with the page, and a height in percent of it would come to nothing. */}
      <Box position="absolute" inset={0}>
        <ReactFlow
          nodes={map.nodes}
          edges={map.edges}
          onNodesChange={map.onNodesChange}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          defaultEdgeOptions={EDGE_DEFAULTS}
          onNodeClick={map.onNodeClick}
          onPaneClick={map.closeFocus}
          fitView
          fitViewOptions={FIT_VIEW}
          minZoom={0.3}
          maxZoom={1.8}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={PRO_OPTIONS}
          style={CANVAS_STYLE}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--chakra-colors-border)" />
          <Controls showInteractive={false} position="bottom-left" />
          <FitOnResize />
          {map.focused && <StagePanel column={map.focused} onOpen={onTaskClick} onClose={map.closeFocus} />}
        </ReactFlow>
      </Box>
    </Box>
  )
})
