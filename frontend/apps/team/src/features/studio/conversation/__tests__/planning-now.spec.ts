import { describe, expect, it } from 'vitest'
import { planningNow } from '../utils/planning-now'
import { type TimelineItem, type TurnBlock } from '../utils/timeline-types'

const planning = (isOn: boolean): TurnBlock => ({ type: 'planning', id: String(isOn), isOn })
const turn = (state: string, blocks: TurnBlock[] = []): TimelineItem => ({
  type: 'turn',
  id: `${state}-${blocks.length}`,
  sourceId: 'r',
  speaker: 'teammate',
  status: 'idle',
  isLive: state === 'running',
  at: '',
  isLatest: true,
  blocks,
})

describe('planningNow', () => {
  it('should be planning once the reply says it started', () => {
    expect(planningNow([turn('running', [planning(true)])])).toBe(true)
  })

  it('should stop once the reply says it stopped, or the reply is over', () => {
    expect(planningNow([turn('running', [planning(true), planning(false)])])).toBe(false)
    expect(planningNow([turn('done', [planning(true)])])).toBe(false)
  })

  it('should not plan a reply that never started planning', () => {
    expect(planningNow([turn('running')])).toBe(false)
  })
})
