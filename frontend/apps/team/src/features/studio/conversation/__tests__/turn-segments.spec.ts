import { describe, expect, it } from 'vitest'
import type { TurnBlock } from '../utils/timeline-types'
import { turnSegments } from '../utils/turn-segments'
import { run } from '../../__tests__/fixtures'

const work = (id: string): TurnBlock => ({ type: 'work', id, steps: [] })
const prose = (id: string): TurnBlock => ({ type: 'prose', id, text: id, isTyping: false })

describe('turnSegments', () => {
  it('should keep the tool calls between two things said as their own lines', () => {
    const segments = turnSegments([work('w1'), prose('p1'), work('w2')])

    expect(segments.map((segment) => segment.type)).toEqual(['tools', 'prose', 'tools'])
  })

  it('should gather what a run came to, in a row, into one list of cards', () => {
    const segments = turnSegments([
      work('w1'),
      { type: 'pull-request', id: 'pr', run: run('p') },
      { type: 'outcome', id: 'o', run: run('o') },
    ])

    expect(segments).toEqual([
      { type: 'tools', block: expect.objectContaining({ id: 'w1' }) },
      {
        type: 'cards',
        id: 'pr',
        blocks: [expect.objectContaining({ id: 'pr' }), expect.objectContaining({ id: 'o' })],
      },
    ])
  })

  it('should keep the test cases on their own', () => {
    const segments = turnSegments([work('w1'), { type: 'qa-checklist', id: 'q', run: run('r') }])

    expect(segments.map((segment) => segment.type)).toEqual(['tools', 'checklist'])
  })
})
