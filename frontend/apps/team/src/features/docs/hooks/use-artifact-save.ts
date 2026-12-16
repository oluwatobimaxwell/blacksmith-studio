import { useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { PurposeEnum, type ProjectDocument } from '@blacksmith/api'
import { artifactFileTextKey, useUpdateProjectDoc } from '@blacksmith/common/queries/project-docs'
import { useGrantedUpload } from '@blacksmith/common/queries/uploads'
import { artifactActions } from '@/stores'
import { useStableCallback } from '@/shared/hooks'
import type { ArtifactDraftCodec } from '../utils/artifact-draft'
import { useServerDraft } from './use-server-draft'

/** Saving an artifact's draft from the store, as it is now, if it has anything unsaved and nothing is saving. A changed
 *  file is put in storage straight from here and its upload sent. Where saving is goes to the store, never to whoever
 *  calls this. */
export function useArtifactSave<D extends { title: string }>(
  doc: ProjectDocument,
  codec: ArtifactDraftCodec<D>,
  fileText?: string,
) {
  const queryClient = useQueryClient()
  const update = useUpdateProjectDoc()
  const putFile = useGrantedUpload(PurposeEnum.ARTIFACT)
  const serverDraft = useServerDraft(doc, codec, fileText)
  const saved = useRef({ serverDraft, fileText })
  saved.current = { serverDraft, fileText }

  return useStableCallback(() => {
    const entry = artifactActions.get(doc.id)
    if (!entry?.isDirty || entry.saving === 'saving') return
    const written = entry.draft as D
    if (!written.title.trim()) return
    const { fileText: changedFile, ...fields } = codec.toSave(written, saved.current.serverDraft)
    const failed = () => artifactActions.failed(doc.id)
    const persist = (upload?: Record<string, unknown>) =>
      update.mutate(
        { docId: doc.id, ...fields, content: upload ?? fields.content },
        {
          onSuccess: (savedDoc) => {
            // The saved version's file is the one just put in storage, or the one it had: kept as it, never read back.
            const savedFile = changedFile ?? saved.current.fileText
            if (codec.file && savedFile !== undefined)
              queryClient.setQueryData(artifactFileTextKey(savedDoc), savedFile)
            artifactActions.saved(doc.id, written, codec.same)
          },
          onError: failed,
        },
      )
    artifactActions.saving(doc.id)
    if (changedFile === undefined || !codec.file) return persist()
    putFile(new File([changedFile], codec.file.name, { type: 'text/plain' }), doc.project, {
      onSuccess: (uploadId) => persist({ upload_id: uploadId }),
      onError: failed,
    })
  })
}
