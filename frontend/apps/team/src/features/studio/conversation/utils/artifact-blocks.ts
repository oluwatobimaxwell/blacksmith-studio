import type { ArtifactStep } from '@blacksmith/common'
import type { TurnBlock } from './timeline-types'
import { withReplacedBlock } from './with-replaced-block'

type ArtifactBlock = Extract<TurnBlock, { type: 'artifact' }>

/** The blocks with one artifact the agent wrote or changed: one card per artifact in a turn, so changing one again
 *  moves its card onto the latest call, where it first showed. A new one is known by its id only once it has
 *  answered, so it is never matched. */
export function withArtifactStep(blocks: readonly TurnBlock[], block: ArtifactBlock): TurnBlock[] {
  return withReplacedBlock(blocks, block, (each) => each.type === 'artifact' && isSameArtifact(each.step, block.step))
}

function isSameArtifact(was: ArtifactStep, now: ArtifactStep): boolean {
  return Boolean(now.documentId) && was.documentId === now.documentId
}
