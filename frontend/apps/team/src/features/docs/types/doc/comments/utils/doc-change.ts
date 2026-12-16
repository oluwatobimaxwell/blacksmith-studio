/** A change suggested in a doc's comment: in one block, the words to find and what takes their place. */
export interface DocChange {
  block_id: string
  find: string
  replace: string
}

/** The change, read from what the server sent; none if it is not a doc's. */
export function docChange(change: unknown): DocChange | null {
  if (!change || typeof change !== 'object') return null
  const { block_id, find, replace } = change as Partial<DocChange>
  if (typeof block_id !== 'string' || typeof find !== 'string' || typeof replace !== 'string') return null
  return { block_id, find, replace }
}
