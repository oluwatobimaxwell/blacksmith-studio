/** Where a board's thread points: one element, by its id, or a spot on the board, in scene coordinates. */
export type BoardAnchor = { elementId: string } | { x: number; y: number }

/** A thread's anchor as the board reads it; null for one it cannot place. */
export function boardAnchor(anchor: unknown): BoardAnchor | null {
  if (!anchor || typeof anchor !== 'object') return null
  const { element_id: elementId, x, y } = anchor as Record<string, unknown>
  if (typeof elementId === 'string' && elementId) return { elementId }
  if (typeof x === 'number' && typeof y === 'number') return { x, y }
  return null
}
