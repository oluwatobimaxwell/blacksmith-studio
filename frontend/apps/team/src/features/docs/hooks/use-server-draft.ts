import { useMemo } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import type { ArtifactDraftCodec } from '../utils/artifact-draft'

/** The saved version as a draft, one object per version of the doc rather than per render; none while a type's file
 *  is still being read. */
export function useServerDraft<D extends { title: string }>(
  doc: ProjectDocument,
  codec: ArtifactDraftCodec<D>,
  fileText?: string,
): D | undefined {
  const isFileRead = !codec.file || !doc.file_url || fileText !== undefined
  return useMemo(() => (isFileRead ? codec.of(doc, fileText) : undefined), [doc, codec, fileText, isFileRead])
}
