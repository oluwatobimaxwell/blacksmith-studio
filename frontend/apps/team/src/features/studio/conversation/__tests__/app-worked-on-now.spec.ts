import { describe, expect, it } from 'vitest'
import { appWorkedOnNow } from '../utils/app-worked-on-now'
import type { TimelineItem } from '../utils/timeline-types'

const turnEndingWith = (block: object) =>
  [{ type: 'turn', blocks: [{ type: 'text' }, block] }] as unknown as TimelineItem[]

describe('appWorkedOnNow', () => {
  it("should name the app the latest reply's last step is on", () => {
    expect(appWorkedOnNow(turnEndingWith({ type: 'app', key: 'acme.savings' }))).toBe('acme.savings')
  })

  it('should name none once the reply has moved on, or before there is a reply', () => {
    expect(appWorkedOnNow(turnEndingWith({ type: 'work' }))).toBe('')
    expect(appWorkedOnNow([])).toBe('')
  })
})
