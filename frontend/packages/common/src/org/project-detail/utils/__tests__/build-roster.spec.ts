import type { DeveloperDailySummary } from '@blacksmith/api'
import { describe, expect, it } from 'vitest'
import type { ProjectDeveloper } from '../../data/use-org-project-reads'
import { buildRoster } from '../build-roster'

const developer = (id: string, name: string) => ({ id, name, email: `${id}@example.com` }) as ProjectDeveloper
const update = (id: string, created_at: string) => ({ developer: { id }, created_at }) as DeveloperDailySummary

describe('buildRoster', () => {
  it('should list everyone by name, each with their latest update', () => {
    const roster = buildRoster(
      [developer('2', 'Zara'), developer('1', 'Ada')],
      [update('2', '2026-12-10'), update('2', '2026-12-09')],
    )

    expect(roster.map((entry) => [entry.developer.name, entry.lastUpdateAt])).toEqual([
      ['Ada', null],
      ['Zara', '2026-12-10'],
    ])
  })
})
