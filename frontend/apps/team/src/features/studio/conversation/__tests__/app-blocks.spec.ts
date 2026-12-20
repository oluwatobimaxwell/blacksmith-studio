import { describe, expect, it } from 'vitest'
import type { WorkStep } from '@blacksmith/common'
import type { TurnBlock } from '../utils/timeline-types'
import { withStep } from '../utils/turn-blocks'

const app = (seq: number, record: object): WorkStep => ({
  seq,
  line: JSON.stringify(record),
  kind: 'app',
  ref: `tu-${seq}`,
})
const said = (seq: number, line: string): WorkStep => ({ seq, line, kind: 'said' })

function blocksOf(steps: WorkStep[]): TurnBlock[] {
  return steps.reduce<TurnBlock[]>((blocks, step) => withStep(blocks, 'run', step), [])
}

describe('app blocks', () => {
  it('should draw making an app and the work in its folder as one card, moved on to its latest step', () => {
    const blocks = blocksOf([
      app(1, { tool: 'start_app', id: 'acme.savings', name: 'Savings' }),
      said(2, 'Building it now.'),
      app(3, { tool: 'work', id: 'acme.savings', line: 'editing `ui/app.tsx`' }),
      app(4, { tool: 'work', id: 'acme.savings', line: 'running `npm run build`' }),
    ])

    expect(blocks.map((block) => block.type)).toEqual(['prose', 'app'])
    const card = blocks[1]
    expect(card?.type === 'app' && [card.id, card.name, card.calls, card.work.steps.map((step) => step.line)]).toEqual([
      'run:1',
      'Savings',
      [{ tool: 'start_app', ref: 'tu-1' }],
      ['editing `ui/app.tsx`', 'running `npm run build`'],
    ])
  })

  it('should give each app its own card', () => {
    const blocks = blocksOf([
      app(1, { tool: 'work', id: 'acme.savings', line: 'reading `manifest.json`' }),
      app(2, { tool: 'work', id: 'acme.roadmap', line: 'reading `manifest.json`' }),
    ])

    expect(blocks.map((block) => block.type === 'app' && block.key)).toEqual(['acme.savings', 'acme.roadmap'])
  })

  it('should keep work on the repository out of the card', () => {
    const blocks = blocksOf([
      app(1, { tool: 'work', id: 'acme.savings', line: 'reading `manifest.json`' }),
      { seq: 2, line: 'reading `src/app.py`' },
    ])

    expect(blocks.map((block) => block.type)).toEqual(['app', 'work'])
  })
})
