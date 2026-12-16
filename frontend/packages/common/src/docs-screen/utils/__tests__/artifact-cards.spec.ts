import { describe, expect, it } from 'vitest'
import { Shapes } from 'lucide-react'
import { docReference } from '../doc-reference'
import { withArtifactTypes } from '../artifact-cards'

const sent = docReference({ title: 'Login system', to: '/w/projects/p1/docs/d1' }, 0, 'Artifact')

describe('withArtifactTypes', () => {
  it("should name an older card's type with its glyph once the artifact is read", () => {
    expect(withArtifactTypes([sent], () => 'whiteboard')[0]).toMatchObject({
      title: 'Login system',
      detail: 'Whiteboard',
      mark: { icon: Shapes, color: 'pink.400' },
      href: '/w/projects/p1/docs/d1',
    })
  })

  it('should leave a card as an artifact until it is read, and one that says its type alone', () => {
    const [card] = withArtifactTypes([sent], () => undefined)
    expect(card).toMatchObject({ detail: 'Artifact' })
    expect(card?.mark).toBeUndefined()
    const page = docReference({ title: 'Home', to: '/docs/d2', format: 'page' }, 1)
    expect(withArtifactTypes([page], () => 'whiteboard')[0]).toBe(page)
  })
})
