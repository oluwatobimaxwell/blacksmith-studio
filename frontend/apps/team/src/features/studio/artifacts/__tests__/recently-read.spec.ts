import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { recentlyRead } from '../utils/recently-read'

const doc = (id: string, readAt: string | null) => ({ id, last_read_at: readAt }) as ProjectDocument

describe('recentlyRead', () => {
  it('should list the artifacts opened, the latest first, up to the most asked', () => {
    const docs = [
      doc('a', '2026-12-01T10:00:00Z'),
      doc('b', null),
      doc('c', '2026-12-03T10:00:00Z'),
      doc('d', '2026-12-02T10:00:00Z'),
    ]
    expect(recentlyRead(docs, 2).map((each) => each.id)).toEqual(['c', 'd'])
  })
})
