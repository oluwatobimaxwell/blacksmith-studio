import { describe, expect, it } from 'vitest'
import { settledWaiting } from '../utils/settled-waiting'
import type { TimelineItem, TurnItem } from '../utils/timeline-types'

const message = (id: string, isWaiting: boolean) => ({ type: 'message', id, isWaiting }) as unknown as TimelineItem
const turn = (id: string, isLive: boolean) => ({ type: 'turn', id, isLive }) as unknown as TurnItem

describe('settledWaiting', () => {
  it('should stop a message waiting once a turn after it has ended', () => {
    const [sent] = settledWaiting([message('m', true), turn('t', false)])
    expect(sent).toMatchObject({ isWaiting: false })
  })

  it('should keep a message waiting while the turn after it is live', () => {
    const [sent] = settledWaiting([message('m', true), turn('t', true)])
    expect(sent).toMatchObject({ isWaiting: true })
  })

  it('should keep the newest message waiting when only turns before it ended', () => {
    const items = settledWaiting([turn('t', false), message('m', true)])
    expect(items[1]).toMatchObject({ isWaiting: true })
  })
})
