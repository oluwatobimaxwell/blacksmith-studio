import { describe, expect, it } from 'vitest'
import type { Sprint } from '@blacksmith/api'
import { sprintTargets } from '../sprint-targets'

const sprint = (id: string, number: number, status: string) =>
  ({ id, number, status, name: `Sprint ${number}` }) as Sprint

describe('sprintTargets', () => {
  it('should offer the running sprint first, then those to come, never the current one or one that is over', () => {
    const sprints = [
      sprint('s3', 3, 'planned'),
      sprint('s1', 1, 'completed'),
      sprint('s2', 2, 'active'),
      sprint('s4', 4, 'planned'),
      sprint('s5', 5, 'draft'),
    ]

    expect(sprintTargets(sprints, 's4')).toEqual([
      { id: 's2', label: 'Sprint 2 (running)' },
      { id: 's3', label: 'Sprint 3' },
    ])
  })

  it('should offer the backlog after the sprints, unless the ticket is already there', () => {
    const backlog = { id: 'b', number: 0, status: 'planned', name: 'Backlog', is_backlog: true } as Sprint

    expect(sprintTargets([sprint('s2', 2, 'active')], 's2', backlog)).toEqual([{ id: 'b', label: 'Backlog' }])
    expect(sprintTargets([sprint('s2', 2, 'active')], 'b', backlog)).toEqual([
      { id: 's2', label: 'Sprint 2 (running)' },
    ])
  })
})
