import type { Edge, Node } from '@xyflow/react'
import { NODE_WIDTH, type PathGraph, type PathStop } from '../path-graph'
import type { LitPath } from '../hooks/use-path-walk'

export interface PathNodeData extends Record<string, unknown> {
  stop: PathStop
  isLit: boolean
  reach: number
}

/** The path as React Flow draws it, lit as far as the walk has got. */
export function lightPath({ stops, links }: PathGraph, lit: LitPath): { nodes: Node<PathNodeData>[]; edges: Edge[] } {
  return {
    nodes: stops.map((stop) => ({
      id: stop.id,
      type: 'path',
      position: { x: stop.x, y: stop.y },
      width: NODE_WIDTH,
      data: {
        stop: { ...stop, title: lit.at[stop.id]?.title ?? stop.title },
        isLit: lit.stops.has(stop.id),
        reach: lit.stops.has(stop.id) ? (lit.at[stop.id]?.reach ?? 0) : 0,
      },
      draggable: false,
      selectable: false,
    })),
    edges: links.map((link) => {
      const isLit = lit.stops.has(link.source) && lit.stops.has(link.target)
      return {
        ...link,
        type: 'default',
        animated: isLit,
        style: {
          stroke: isLit ? 'var(--chakra-colors-brand)' : 'var(--chakra-colors-border)',
          strokeWidth: isLit ? 2 : 1.5,
          transition: 'stroke 700ms ease',
        },
      }
    }),
  }
}
