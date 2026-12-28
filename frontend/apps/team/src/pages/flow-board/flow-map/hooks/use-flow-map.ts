import { useCallback, useMemo } from 'react'
import type { NodeMouseHandler } from '@xyflow/react'
import type { Task, TaskStatusEnum } from '@blacksmith/api'
import { useMovingRoutes, useWorkingRoutes } from '@/stores'
import type { FlowColumn } from '../../utils'
import { boardTaskIdsKey, flowEdges, stageNodes } from '../utils'
import { useFlowMapLive } from './use-flow-map-live'
import { useMeasuredNodes } from './use-measured-nodes'
import { useStageFocus } from './use-stage-focus'

interface Input {
  projectId: string
  columns: FlowColumn[]
  onOpen: (task: Task) => void
}

/** The board as a flow: a node per stage with its tickets, the edges between them, kept live from the project's
 *  channel, and the stage opened beside it with every ticket in it. The nodes change only as the tickets or the opened
 *  stage do; what runs and moves, each stage and edge reads for itself. */
export function useFlowMap({ projectId, columns, onOpen }: Input) {
  const idsKey = boardTaskIdsKey(columns)
  const taskIds = useMemo(() => new Set(idsKey ? idsKey.split(',') : []), [idsKey])
  useFlowMapLive(projectId, taskIds)

  const focus = useStageFocus()
  const built = useMemo(() => stageNodes(columns, focus.stage, onOpen), [columns, focus.stage, onOpen])
  const { nodes, onNodesChange } = useMeasuredNodes(built)

  const workingRoutes = useWorkingRoutes()
  const movingRoutes = useMovingRoutes()
  const edges = useMemo(
    () => flowEdges(new Set(columns.map(({ stage }) => stage.stage)), workingRoutes, movingRoutes),
    [columns, workingRoutes, movingRoutes],
  )

  const focused = columns.find(({ stage }) => stage.stage === focus.stage) ?? null
  const { toggle } = focus
  const onNodeClick: NodeMouseHandler = useCallback((_event, node) => toggle(node.id as TaskStatusEnum), [toggle])
  return { nodes, onNodesChange, edges, focused, onNodeClick, closeFocus: focus.close }
}
