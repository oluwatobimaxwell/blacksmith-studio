import { describe, expect, it } from 'vitest'
import type { SearchHit } from '@blacksmith/common/queries/search'
import { hitHref } from '../hit-href'

function hit(id: string, kind: SearchHit['kind']): Pick<SearchHit, 'id' | 'kind' | 'trail'> {
  return { id, kind, trail: { projectId: 'p1', workspaceId: 'w1', parentId: 's1' } as SearchHit['trail'] }
}

describe('hitHref', () => {
  it('should give no href for learning, the feature catalogue and meetings: they belong to the user app', () => {
    for (const kind of ['topic', 'tech', 'feature', 'meeting'] as const) {
      expect(hitHref(hit('x', kind))).toBeNull()
    }
  })

  it('should open a task under its sprint', () => {
    expect(hitHref(hit('t1', 'task'))).toContain('t1')
  })
})
