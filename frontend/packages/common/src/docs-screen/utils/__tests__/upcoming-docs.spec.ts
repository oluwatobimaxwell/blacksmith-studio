import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { upcomingDocs } from '../upcoming-docs'

function doc(over: Partial<ProjectDocument>): ProjectDocument {
  return { id: over.title, title: 'Doc', is_upcoming: false, sprint: null, ...over } as ProjectDocument
}

const s2 = { id: 's2', number: 2, name: 'Behind the counter' }
const s3 = { id: 's3', number: 3, name: 'Stocking the shelves' }

describe('upcomingDocs', () => {
  it('should list later sprints reading together, soonest sprint first', () => {
    const upcoming = upcomingDocs([
      doc({ title: 'C', is_upcoming: true, sprint: s3 }),
      doc({ title: 'Now', sprint: { id: 's1', number: 1, name: 'First' } }),
      doc({ title: 'A', is_upcoming: true, sprint: s2 }),
      doc({ title: 'B', is_upcoming: true, sprint: s2 }),
    ])

    expect(upcoming.map((d) => d.title)).toEqual(['A', 'B', 'C'])
  })

  it('should leave out everything already released', () => {
    expect(upcomingDocs([doc({ title: 'Ref' })])).toEqual([])
  })
})
