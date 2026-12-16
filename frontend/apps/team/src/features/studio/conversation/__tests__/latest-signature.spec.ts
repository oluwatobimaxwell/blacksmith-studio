import { describe, expect, it } from 'vitest'
import type { TimelineItem } from '../utils/timeline-types'
import { latestSignature } from '../utils/latest-signature'

const turn = (blocks: unknown[]) => ({ type: 'turn', id: 't1', blocks }) as unknown as TimelineItem

describe('latestSignature', () => {
  it('should change as the newest paragraph grows', () => {
    const before = latestSignature([turn([{ type: 'prose', id: 'p', text: 'Hel', isTyping: true }])])
    const after = latestSignature([turn([{ type: 'prose', id: 'p', text: 'Hello', isTyping: true }])])

    expect(before).not.toBe(after)
  })

  it('should stay the same when nothing at the bottom changed', () => {
    const items = [turn([{ type: 'work', id: 'w', steps: [{}, {}] }])]

    expect(latestSignature(items)).toBe(latestSignature([...items]))
  })

  it('should read an empty conversation', () => {
    expect(latestSignature([])).toBe('0')
  })
})
