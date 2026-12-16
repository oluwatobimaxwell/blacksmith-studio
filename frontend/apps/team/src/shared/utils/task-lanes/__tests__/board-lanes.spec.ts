import { describe, expect, it } from 'vitest'
import { BOARD_LANES, visibleBoardLanes } from '../board-lanes'

describe('BOARD_LANES', () => {
  it('should put In review before Blocked so review work is never the lane pushed off-screen', () => {
    expect(BOARD_LANES.map((lane) => lane.label)).toEqual([
      'To do',
      'In progress',
      'In review',
      'QA',
      'Design review',
      'Blocked',
      'Done',
    ])
  })

  it('should show QA and design review only where the project runs them, or a ticket sits in them', () => {
    const empty = Object.fromEntries(BOARD_LANES.map((lane) => [lane.id, []])) as unknown as Parameters<
      typeof visibleBoardLanes
    >[1]
    const ids = (lanes: ReturnType<typeof visibleBoardLanes>) => lanes.map((lane) => lane.id)

    expect(ids(visibleBoardLanes({ qa: false, design_review: false }, empty))).not.toContain('qa')
    expect(ids(visibleBoardLanes({ qa: true, design_review: false }, empty))).toContain('qa')
    expect(ids(visibleBoardLanes({ qa: false, design_review: false }, { ...empty, design_review: [{}] }))).toContain(
      'design_review',
    )
  })

  it('should pulse only the lane where work is live', () => {
    expect(BOARD_LANES.filter((lane) => lane.isPulsing).map((lane) => lane.id)).toEqual(['in_progress'])
  })
})
