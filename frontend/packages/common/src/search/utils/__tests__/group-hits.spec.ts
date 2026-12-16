/**
 * Grouping is drawn; the cursor is flat. These two facts have to stay
 * in step — `flattenGroups` is the list the arrow keys walk, so if it
 * ever disagrees with what is rendered, ↵ opens the wrong result.
 */
import { describe, expect, it } from 'vitest'
import type { SearchHit, SearchKind } from '../../../queries/search'
import { flattenGroups, groupHits } from '../group-hits'

const TRAIL = {
  workspaceId: 'w',
  workspaceName: 'W',
  projectId: 'p',
  projectName: 'P',
  parentId: '',
  parentLabel: '',
}

function hit(id: string, kind: SearchKind): SearchHit {
  return {
    id,
    kind,
    title: id,
    snippet: '',
    trail: TRAIL,
    updatedAt: '',
    avatarUrl: '',
    match: 'lexical',
    score: 1,
    meta: [],
    matchedTerms: [],
  }
}

describe('groupHits', () => {
  it('should group by family in fixed reading order', () => {
    const groups = groupHits([hit('p1', 'project'), hit('t1', 'task'), hit('d1', 'doc')])

    expect(groups.map((group) => group.family)).toEqual(['work', 'knowledge', 'places'])
  })

  it('should omit families with nothing in them', () => {
    const groups = groupHits([hit('t1', 'task')])

    expect(groups).toHaveLength(1)
    expect(groups[0]?.label).toBe('Work')
  })

  it('should cap a family while still reporting its true size', () => {
    const groups = groupHits([hit('t1', 'task'), hit('t2', 'task'), hit('t3', 'task')], 2)

    expect(groups[0]?.hits).toHaveLength(2)
    expect(groups[0]?.total).toBe(3)
  })
})

describe('flattenGroups', () => {
  it('should walk the rendered rows in the order they are drawn', () => {
    const groups = groupHits([hit('d1', 'doc'), hit('t1', 'task'), hit('t2', 'task')], 1)

    expect(flattenGroups(groups).map((row) => row.id)).toEqual(['t1', 'd1'])
  })
})
