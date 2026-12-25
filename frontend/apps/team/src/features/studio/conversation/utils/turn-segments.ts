import type { TurnBlock } from './timeline-types'

/** The blocks a turn draws as cards, which run together into one list. */
export type CardBlock = Extract<TurnBlock, { type: 'pull-request' | 'outcome' }>

/** A turn, cut where its kind of content changes: what was said, the tool calls
 *  between, a run of cards, a checklist. */
export type TurnSegment =
  | { type: 'prose'; block: Extract<TurnBlock, { type: 'prose' }> }
  | { type: 'tools'; block: Extract<TurnBlock, { type: 'work' }> }
  | { type: 'cards'; id: string; blocks: CardBlock[] }
  | { type: 'checklist'; block: Extract<TurnBlock, { type: 'qa-checklist' }> }
  | { type: 'question'; block: Extract<TurnBlock, { type: 'question' }> }
  | { type: 'plan'; block: Extract<TurnBlock, { type: 'plan' }> }
  | { type: 'server-command'; block: Extract<TurnBlock, { type: 'server-command' }> }
  | { type: 'preview'; block: Extract<TurnBlock, { type: 'preview' }> }
  | { type: 'artifact'; block: Extract<TurnBlock, { type: 'artifact' }> }
  | { type: 'flow'; block: Extract<TurnBlock, { type: 'flow' }> }
  | { type: 'github'; block: Extract<TurnBlock, { type: 'github' }> }
  | { type: 'app'; block: Extract<TurnBlock, { type: 'app' }> }
  | { type: 'skill'; block: Extract<TurnBlock, { type: 'skill' }> }
  | { type: 'interrupted'; block: Extract<TurnBlock, { type: 'interrupted' }> }
  | { type: 'proposal'; block: Extract<TurnBlock, { type: 'proposal' }> }
  | { type: 'tool-card'; block: Extract<TurnBlock, { type: 'card' }> }

/** The blocks in order, with consecutive cards gathered into one list. */
export function turnSegments(blocks: readonly TurnBlock[]): TurnSegment[] {
  const segments: TurnSegment[] = []
  for (const block of blocks) {
    const last = segments[segments.length - 1]
    if (block.type === 'answer' || block.type === 'planning' || block.type === 'suggestion') continue
    if (block.type === 'prose') segments.push({ type: 'prose', block })
    else if (block.type === 'work') segments.push({ type: 'tools', block })
    else if (block.type === 'qa-checklist') segments.push({ type: 'checklist', block })
    else if (block.type === 'question') segments.push({ type: 'question', block })
    else if (block.type === 'plan') segments.push({ type: 'plan', block })
    else if (block.type === 'server-command') segments.push({ type: 'server-command', block })
    else if (block.type === 'preview') segments.push({ type: 'preview', block })
    else if (block.type === 'artifact') segments.push({ type: 'artifact', block })
    else if (block.type === 'flow') segments.push({ type: 'flow', block })
    else if (block.type === 'github') segments.push({ type: 'github', block })
    else if (block.type === 'app') segments.push({ type: 'app', block })
    else if (block.type === 'skill') segments.push({ type: 'skill', block })
    else if (block.type === 'interrupted') segments.push({ type: 'interrupted', block })
    else if (block.type === 'proposal') segments.push({ type: 'proposal', block })
    else if (block.type === 'card') segments.push({ type: 'tool-card', block })
    else if (last?.type === 'cards') last.blocks.push(block)
    else segments.push({ type: 'cards', id: block.id, blocks: [block] })
  }
  return segments
}
