/** A line saying how a move between servers stands, and whether it is why one failed. */
export interface MoveLine {
  text: string
  isError: boolean
}

/** Under way to the node `to` names, said by `moving`; else why the last move failed; else nothing. */
export function moveLine(
  nodes: readonly { id: string; name: string }[],
  to: string | null | undefined,
  error: string,
  moving: (name: string) => string,
): MoveLine | null {
  const node = nodes.find((each) => each.id === to)
  if (node) return { text: moving(node.name), isError: false }
  return error ? { text: error, isError: true } : null
}
