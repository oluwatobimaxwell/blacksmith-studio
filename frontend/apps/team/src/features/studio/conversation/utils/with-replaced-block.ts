import type { TurnBlock } from './timeline-types'

/** The blocks with `block` in the place of the first that `isSame` matches, keeping that one's id so it stays where it
 *  first showed; or with `block` added when none does. For a card a later call updates rather than repeats. */
export function withReplacedBlock<B extends TurnBlock>(
  blocks: readonly TurnBlock[],
  block: B,
  isSame: (each: TurnBlock) => boolean,
): TurnBlock[] {
  const at = blocks.findIndex(isSame)
  if (at < 0) return [...blocks, block]
  return blocks.map((each, index) => (index === at ? { ...block, id: each.id } : each))
}
