import { AppWindow, FileText } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { artifactMark } from '../artifact-mark'

describe('artifactMark', () => {
  it('should give each type its own glyph, colour, name and group name', () => {
    expect(artifactMark('page')).toEqual({ icon: AppWindow, color: 'purple.400', label: 'Page', plural: 'Pages' })
    expect(artifactMark('doc')).toEqual({ icon: FileText, color: 'blue.400', label: 'Doc', plural: 'Docs' })
  })

  it("should show a doc's mark for a type not known yet", () => {
    expect(artifactMark(undefined)).toEqual(artifactMark('doc'))
    expect(artifactMark('hologram')).toEqual(artifactMark('doc'))
  })
})
