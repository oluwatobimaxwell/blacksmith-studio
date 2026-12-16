import type { Block } from '@blocknote/core'

/** A block's content without its id, which changes whenever a doc is rebuilt from its markdown. */
export function blockContent(block: Block): string {
  const { id: _id, ...content } = block
  return JSON.stringify(content)
}

/** The id of the first top-level block whose content differs from what was there before, or of the last block when
 *  only some were taken away; null when nothing changed. */
export function firstChangedBlock(before: string[], after: Block[]): string | null {
  const at = after.findIndex((block, index) => before[index] !== blockContent(block))
  if (at !== -1) return after[at]!.id
  return before.length > after.length ? (after.at(-1)?.id ?? null) : null
}
