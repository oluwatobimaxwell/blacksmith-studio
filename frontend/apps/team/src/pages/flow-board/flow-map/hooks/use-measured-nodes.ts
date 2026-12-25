import { useCallback, useMemo, useState } from 'react'
import type { Dimensions, Node, OnNodesChange } from '@xyflow/react'

/** The nodes with the sizes React Flow measured for them, kept as the nodes are built afresh: without them, every new
 *  node is hidden and measured again, and the flow blinks each time a ticket moves. */
export function useMeasuredNodes<T extends Node>(nodes: T[]): { nodes: T[]; onNodesChange: OnNodesChange<T> } {
  const [sizes, setSizes] = useState<Record<string, Dimensions>>({})
  const onNodesChange: OnNodesChange<T> = useCallback((changes) => {
    const measured = changes.flatMap((change) =>
      change.type === 'dimensions' && change.dimensions ? [[change.id, change.dimensions] as const] : [],
    )
    if (measured.length) setSizes((held) => ({ ...held, ...Object.fromEntries(measured) }))
  }, [])
  const sized = useMemo(
    () => nodes.map((node) => (sizes[node.id] ? { ...node, measured: sizes[node.id] } : node)),
    [nodes, sizes],
  )
  return { nodes: sized, onNodesChange }
}
