import type { ArtifactStep } from '@blacksmith/common'
import type { TurnBlock } from './timeline-types'

type ArtifactBlock = Extract<TurnBlock, { type: 'artifact' }>

/** The blocks with one artifact the agent wrote or changed: one card per artifact in a turn, so changing one again
 *  moves its card onto the latest call, where it first showed. A new one is known by its id only once it has
 *  answered, so it is never matched. */
export function withArtifactStep(blocks: readonly TurnBlock[], block: ArtifactBlock): TurnBlock[] {
  const same = (each: TurnBlock) => each.type === 'artifact' && isSameArtifact(each.step, block.step)
  const at = blocks.findIndex(same)
  if (at < 0) return [...blocks, block]
  return blocks.map((each, index) => (index === at ? { ...block, id: each.id } : each))
}

function isSameArtifact(was: ArtifactStep, now: ArtifactStep): boolean {
  return Boolean(now.documentId) && was.documentId === now.documentId
}
