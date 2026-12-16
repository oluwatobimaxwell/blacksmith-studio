import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { DocView } from '../../components/doc-view'
import { FileView } from '../../components/file-view'
import { DocEditor } from '../../types/doc'
import { PageEditor } from '../../types/page'
import { CanvasEditor } from '../../types/whiteboard/canvas'
import { artifactView } from '../artifact-views'

const doc = (format: ProjectDocument['format'], editor: string = format ?? 'doc') =>
  ({ id: 'd', format, editor }) as ProjectDocument

describe('artifactView', () => {
  it('should open each written type in its own editor, and an uploaded file as it is', () => {
    expect([artifactView(doc('doc')), artifactView(doc('page')), artifactView(doc('file'))]).toEqual([
      DocEditor,
      PageEditor,
      FileView,
    ])
  })

  it('should open a whiteboard on our board, the editor the server names for it', () => {
    expect(artifactView(doc('whiteboard', 'canvas'))).toBe(CanvasEditor)
  })

  it('should read a type with no editor yet as its text', () => {
    expect(artifactView(doc('sheet'))).toBe(DocView)
  })
})
