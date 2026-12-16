import { describe, expect, it } from 'vitest'
import type { ArtifactThread } from '@blacksmith/api'
import { docAnchors } from '../utils/doc-anchors'

const thread = (id: string, status: string, suggestions: unknown[] = []) =>
  ({ id, status, anchor: { block_id: 'b-1' }, quote: 'that nobody owns', suggestions }) as unknown as ArtifactThread

describe('docAnchors', () => {
  it('should place open threads only, with the words a pending suggestion removes and puts in', () => {
    const pending = { status: 'pending', change: { block_id: 'b-1', find: 'nobody', replace: 'no one' } }

    expect(docAnchors([thread('open', 'open', [pending]), thread('done', 'resolved')])).toEqual([
      {
        key: 'open',
        blockId: 'b-1',
        quote: 'that nobody owns',
        suggestion: { removal: 'nobody', insertion: 'no one' },
      },
    ])
  })
})
