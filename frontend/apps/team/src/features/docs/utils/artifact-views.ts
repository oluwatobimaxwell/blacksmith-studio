import type { ComponentType } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { DocView } from '../components/doc-view'
import { FileView } from '../components/file-view'
import { DocEditor } from '../types/doc'
import { PageEditor } from '../types/page'
import { CanvasEditor } from '../types/whiteboard/canvas'

export interface ArtifactViewProps {
  doc: ProjectDocument
  errorMessage: string | null
  /** Asks the agent for a change to the artifact; left out where there is none beside it. */
  onAskAgent?: (request: string) => void
}

/** What an artifact opens in, by the editor the server names for it: a written one in its own editor, written in
 *  place, a whiteboard in our own format on the new board, an uploaded file as it is. One with none yet reads as its
 *  text, which every type keeps. */
const VIEWS: Record<string, ComponentType<ArtifactViewProps>> = {
  doc: DocEditor,
  page: PageEditor,
  canvas: CanvasEditor,
  file: FileView,
}

export function artifactView(doc: ProjectDocument): ComponentType<ArtifactViewProps> {
  return VIEWS[doc.editor] ?? DocView
}
