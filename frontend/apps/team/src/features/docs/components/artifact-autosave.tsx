import type { ProjectDocument } from '@blacksmith/api'
import { useArtifactFileText } from '@blacksmith/common/queries/project-docs'
import { useArtifactSave } from '../hooks/use-artifact-save'
import { useAutosave } from '../hooks/use-autosave'
import type { ArtifactDraftCodec } from '../utils/artifact-draft'

interface Props<D extends { title: string }> {
  doc: ProjectDocument
  codec: ArtifactDraftCodec<D>
  delayMs?: number
}

/** Beside an artifact's editor, showing nothing: saves its draft a moment after the last change. Saving redraws only
 *  this, never the editor. */
export function ArtifactAutosave<D extends { title: string }>({ doc, codec, delayMs }: Props<D>) {
  const file = useArtifactFileText(codec.file ? doc : undefined)
  useAutosave(doc.id, useArtifactSave(doc, codec, file.data), delayMs)
  return null
}
