import type { Block } from '@blocknote/core'

/** Whether two lists of blocks hold the same content, ids and all; none matches only none. */
export function sameBlocks(a: Block[] | null, b: Block[] | null): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}
