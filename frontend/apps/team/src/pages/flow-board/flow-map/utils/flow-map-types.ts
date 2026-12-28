import type { Edge, Node } from '@xyflow/react'
import type { FlowStageCount, Task } from '@blacksmith/api'

export interface StageNodeData extends Record<string, unknown> {
  stage: FlowStageCount
  tasks: Task[]
  /** Opened beside the flow, its tickets all listed. */
  isFocused: boolean
  onOpen: (task: Task) => void
}

export type StageMapNode = Node<StageNodeData, 'stage'>
/** An edge carries nothing of its own: what runs and moves down it, it reads from the flow's store by its route. */
export type FlowMapEdge = Edge<Record<string, never>, 'flow'>
