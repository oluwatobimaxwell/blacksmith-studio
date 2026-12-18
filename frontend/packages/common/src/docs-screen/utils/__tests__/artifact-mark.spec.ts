import { AppWindow, FileText } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { CREATABLE_ARTIFACT_TYPES, artifactMark } from '../artifact-mark'

describe('artifactMark', () => {
  it('should give each type its own glyph, colour, name and group name', () => {
    expect(artifactMark('page')).toEqual({
      icon: AppWindow,
      color: 'purple.400',
      label: 'Page',
      plural: 'Pages',
      hint: 'Build a web page',
    })
    expect(artifactMark('doc')).toEqual({
      icon: FileText,
      color: 'blue.400',
      label: 'Doc',
      plural: 'Docs',
      hint: 'Write and share',
    })
  })

  it("should show a doc's mark for a type not known yet", () => {
    expect(artifactMark(undefined)).toEqual(artifactMark('doc'))
    expect(artifactMark('hologram')).toEqual(artifactMark('doc'))
  })

  it('should offer only the types that can be made yet, in their order', () => {
    expect(CREATABLE_ARTIFACT_TYPES).toEqual(['doc', 'page', 'whiteboard'])
    expect(artifactMark('sheet').hint).toBeUndefined()
  })
})
