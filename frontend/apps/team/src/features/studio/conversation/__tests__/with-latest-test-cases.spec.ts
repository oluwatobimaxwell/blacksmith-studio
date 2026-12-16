import { describe, expect, it } from 'vitest'
import type { TimelineItem } from '../utils/timeline-types'
import { withLatestTestCases } from '../utils/with-latest-test-cases'

const turn = (id: string, skills: string[]) =>
  ({
    type: 'turn',
    id,
    blocks: skills.map((name, at) => ({ type: 'skill', id: `${id}:${at}`, name })),
  }) as unknown as TimelineItem

const drawn = (items: TimelineItem[]) =>
  items.flatMap((item) =>
    item.type === 'turn'
      ? item.blocks.filter((block) => block.type === 'skill' && block.drawsCases).map((block) => block.id)
      : [],
  )

describe('withLatestTestCases', () => {
  it('should mark only the latest turn that wrote test cases to draw them', () => {
    const items = withLatestTestCases([
      turn('a', ['test-cases']),
      turn('b', ['create-pr']),
      turn('c', ['test-cases']),
      turn('d', []),
    ])

    expect(drawn(items)).toEqual(['c:0'])
  })

  it('should leave a chat that never wrote test cases as it was', () => {
    expect(drawn(withLatestTestCases([turn('a', ['create-pr'])]))).toEqual([])
  })
})
