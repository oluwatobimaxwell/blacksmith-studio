import type { TurnBlock } from './timeline-types'

type AppBlock = Extract<TurnBlock, { type: 'app' }>

/** The blocks with one more step on one of the chat's apps: one card per app in a turn, moved on to the latest step,
 *  holding every call and step on it so far. */
export function withAppStep(blocks: readonly TurnBlock[], block: AppBlock): TurnBlock[] {
  const at = blocks.findIndex((each) => each.type === 'app' && each.key === block.key)
  const was = blocks[at]
  if (was?.type !== 'app') return [...blocks, block]
  const merged: AppBlock = {
    ...was,
    name: block.name || was.name,
    calls: [...was.calls, ...block.calls],
    work: { ...was.work, steps: [...was.work.steps, ...block.work.steps] },
  }
  return [...blocks.slice(0, at), ...blocks.slice(at + 1), merged]
}
