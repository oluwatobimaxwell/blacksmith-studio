import { useCallback, useEffect, useRef } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { artifactActions, useArtifactDraftOf } from '@/stores'
import type { ArtifactDraftCodec } from '../utils/artifact-draft'
import { useServerDraft } from './use-server-draft'

/** An artifact being changed in the shape its type is edited in (`codec`), its draft held in the artifacts store: one
 *  draft however many editors show it, kept until it is saved, even past its editor closing or a reload. A type that
 *  keeps a file gives its text as `fileText`, and the draft waits for it. The saved version takes the draft's place
 *  while nobody has written in it. Saving is `ArtifactAutosave`'s, beside the editor, so the editor redraws only as
 *  the draft changes. */
export function useArtifactDraft<D extends { title: string }>(
  doc: ProjectDocument,
  codec: ArtifactDraftCodec<D>,
  fileText?: string,
) {
  const serverDraft = useServerDraft(doc, codec, fileText)
  const start = useRef(serverDraft)
  start.current = serverDraft

  useEffect(() => {
    artifactActions.open(doc.id)
    return () => artifactActions.close(doc.id)
  }, [doc.id])
  useEffect(() => {
    if (serverDraft) artifactActions.take(doc.id, serverDraft, codec.same, 1, codec)
  }, [doc.id, serverDraft, codec])

  const held = useArtifactDraftOf<D>(doc.id)
  return {
    draft: (held && (codec.fits?.(held) ?? true) ? held : serverDraft) ?? codec.empty,
    change: useCallback(
      (part: Partial<D>) =>
        artifactActions.change<D>(doc.id, (was) => ({ ...was, ...part }), codec.same, start.current ?? codec.empty),
      [doc.id, codec],
    ),
  }
}
