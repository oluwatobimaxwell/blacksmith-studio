import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { docCardKind } from '../doc-card-kind'

describe('docCardKind', () => {
  it("should name a written artifact by its type, in its type's colour", () => {
    const doc = { format: 'whiteboard', kind: 'design_note' } as unknown as ProjectDocument
    const mark = artifactMark('whiteboard')
    expect(docCardKind(doc)).toMatchObject({ label: mark.label, color: mark.color })
  })
})
