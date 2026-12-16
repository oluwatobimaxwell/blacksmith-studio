import { describe, expect, it } from 'vitest'
import type { PaginatedSprintList, PaginatedTaskActivityEventList, Sprint, SprintCounts } from '@blacksmith/api'
import { liveFeed } from '../utils/live-feed'
import { liveSprintCounts, liveSprintsPage } from '../utils/live-sprints'

const sprint = (id: string, status: string, start_date: string, number = 1) =>
  ({ id, status, start_date, number }) as unknown as Sprint
const page = (results: Sprint[]): PaginatedSprintList => ({
  count: results.length,
  total_pages: 1,
  page: 1,
  page_size: 20,
  results,
})

describe('liveSprintsPage', () => {
  it('should show the page copy until the socket sends the sprints', () => {
    const db = page([sprint('a', 'active', '2026-09-01')])

    expect(liveSprintsPage(undefined, 'active', db)).toBe(db)
  })

  it('should move a sprint into the list its new status belongs to', () => {
    const sent = [sprint('a', 'completed', '2026-09-01'), sprint('b', 'active', '2026-09-15')]

    const active = liveSprintsPage(sent, 'active', page([sprint('a', 'active', '2026-09-01')]))

    expect(active?.results.map((s) => s.id)).toEqual(['b'])
    expect(active?.count).toBe(1)
  })

  it('should list planned sprints soonest first and the rest newest first', () => {
    const sent = [sprint('late', 'planned', '2026-11-01'), sprint('soon', 'planned', '2026-10-01')]

    expect(liveSprintsPage(sent, 'planned', page([]))?.results.map((s) => s.id)).toEqual(['soon', 'late'])
    const done = sent.map((s) => ({ ...s, status: 'completed' }) as Sprint)
    expect(liveSprintsPage(done, 'completed', page([]))?.results.map((s) => s.id)).toEqual(['late', 'soon'])
  })
})

describe('liveSprintCounts', () => {
  it('should tally the latest sprints by status', () => {
    const db: SprintCounts = { planned: 0, active: 0, completed: 0, archived: 0 }
    const sent = [
      sprint('a', 'active', '2026-09-01'),
      sprint('b', 'planned', '2026-10-01'),
      sprint('c', 'planned', '2026-11-01'),
    ]

    expect(liveSprintCounts(sent, db)).toEqual({ planned: 2, active: 1, completed: 0, archived: 0 })
  })
})

describe('liveFeed', () => {
  const db = {
    count: 1,
    total_pages: 1,
    page: 1,
    page_size: 2,
    results: [{ id: 'old' }],
  } as PaginatedTaskActivityEventList
  const sent = { count: 3, results: [{ id: 'n3' }, { id: 'n2' }, { id: 'old' }] } as never

  it('should replace the newest page with the one the socket sent, to its size', () => {
    const feed = liveFeed(sent, db)

    expect(feed?.results.map((row) => row.id)).toEqual(['n3', 'n2'])
    expect([feed?.count, feed?.total_pages]).toEqual([3, 2])
  })

  it('should keep a later page its reader asked for, with the new count', () => {
    const later = { ...db, page: 2 }

    expect(liveFeed(sent, later)?.results).toBe(later.results)
    expect(liveFeed(sent, later)?.count).toBe(3)
  })
})
