import { useQueryClient } from '@tanstack/react-query'
import {
  projectsDocumentsCreateMutation,
  projectsDocumentsDestroyMutation,
  projectsDocumentsKindsListOptions,
  projectsDocumentsListOptions,
  projectsDocumentsListQueryKey,
  projectsDocumentsMarkReadCreateMutation,
  projectsDocumentsPartialUpdateMutation,
  projectsDocumentsReplaceFileCreateMutation,
  projectsDocumentsRetrieveOptions,
  projectsDocumentsRetrieveQueryKey,
  projectsDocumentsUploadCreateMutation,
  PurposeEnum,
  useApiMutation,
  useApiQuery,
  type ProjectDocument,
  DocumentFormatEnum,
  type DocumentFontEnum,
  type ProjectDocumentKindEnum,
} from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { isDocumentChange } from '../artifact-comments/threads-action'
import { useReadAgainOn } from '../use-read-again-on'
import { useGrantedUpload } from '../uploads'
import { allOf } from '../../utils/all-of'
import type { Callbacks } from '../../utils/callbacks'
import { fail, succeed } from '../../utils/settle'
import { listedDoc } from './utils/listed-doc'

/** The documents list's query: the project's, or only those a studio chat's teammate wrote or changed. */
function projectDocsQuery(projectId: string, sessionId?: string) {
  return { project_id: projectId, ...(sessionId && { session_id: sessionId }) }
}

export function projectDocsQueryKey(projectId: string, sessionId?: string) {
  return projectsDocumentsListQueryKey({ query: projectDocsQuery(projectId, sessionId) })
}

export function projectDocDetailQueryKey(docId: string) {
  return projectsDocumentsRetrieveQueryKey({ path: { id: docId } })
}

/** The project's docs, or only those a studio chat's teammate wrote or changed, read again whenever one is saved or
 *  deleted, by a person or a teammate. */
export function useProjectDocs(projectId: string | undefined, sessionId?: string) {
  useReadAgainOn(
    ChannelKind.Project,
    projectId ?? '',
    EventType.Document,
    projectDocsQueryKey(projectId ?? '', sessionId),
    undefined,
    isDocumentChange,
  )
  return useApiQuery({
    ...projectsDocumentsListOptions({ query: projectDocsQuery(projectId ?? '', sessionId) }),
    enabled: !!projectId,
  })
}

/** One doc, read again when it is saved, so a doc a teammate rewrites while it is open shows its new text. It opens at
 *  once as a list already read it, while its own read is on its way. */
export function useProjectDoc(docId: string | undefined, projectId?: string) {
  const queryClient = useQueryClient()
  useReadAgainOn(
    ChannelKind.Project,
    docId ? (projectId ?? '') : '',
    EventType.Document,
    projectDocDetailQueryKey(docId ?? ''),
    { document_id: docId ?? '' },
    isDocumentChange,
  )
  return useApiQuery({
    ...projectsDocumentsRetrieveOptions({ path: { id: docId ?? '' } }),
    enabled: !!docId,
    placeholderData: () => (docId ? listedDoc(queryClient, docId) : undefined),
  })
}

export function useProjectDocKinds() {
  return useApiQuery(projectsDocumentsKindsListOptions())
}

export function useMarkProjectDocRead() {
  return useApiMutation(projectsDocumentsMarkReadCreateMutation())
}

/** Invalidate every cached docs list + detail variant after a write —
 *  partial-matches on the generated key's `_id` so all project/doc
 *  variants, and the library the Docs page reads, refetch. */
function useInvalidateDocs() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({
      queryKey: [{ _id: 'projectsDocumentsList' }],
    })
    queryClient.invalidateQueries({
      queryKey: [{ _id: 'projectsDocumentsRetrieve' }],
    })
    queryClient.invalidateQueries({
      queryKey: [{ _id: 'projectsDocumentsLibraryRetrieve' }],
    })
  }
}

export interface CreateDocInput {
  projectId: string
  /** The id the page it is written on chose for it, kept when no doc has it yet. */
  id?: string
  kind: ProjectDocumentKindEnum
  /** The artifact type; a doc when left out. */
  format?: DocumentFormatEnum
  title: string
  summary?: string
  /** A doc's markdown. */
  body?: string
  /** Any other type's content, in the shape its type takes; sent in place of `body`. */
  content?: Record<string, unknown>
}

/** POSTs a new document. `project_id` rides in the body (the view
 *  reads it there); the generated request type doesn't include it, so
 *  it's attached here. */
/** Makes a doc; the one made is kept as read, so it opens at once where it was made. */
export function useCreateProjectDoc() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateDocs()
  const mutation = useApiMutation({
    ...projectsDocumentsCreateMutation(),
    onSuccess: (doc) => queryClient.setQueryData(projectDocDetailQueryKey(doc.id), doc),
    onSettled: invalidate,
  })
  return {
    ...mutation,
    mutate: (
      { projectId, id, kind, format, title, summary, body, content }: CreateDocInput,
      callbacks?: Parameters<typeof mutation.mutate>[1],
    ) =>
      mutation.mutate(
        {
          body: {
            project_id: projectId,
            ...(id && { id }),
            kind,
            ...(format && { format }),
            title,
            summary: summary ?? '',
            // Only a doc is written as a body: any other type's readable text is the server's to read out of it.
            body: body ?? (!format || format === DocumentFormatEnum.DOC ? '' : undefined),
            content,
          },
        } as Parameters<typeof mutation.mutate>[0],
        callbacks,
      ),
  }
}

/** Files kept as the project's docs, one each: each put straight into the bucket, then all taken in together, the
 *  docs made given to `onSuccess`. */
export function useUploadProjectDocs(projectId: string | undefined) {
  const invalidate = useInvalidateDocs()
  const put = useGrantedUpload(PurposeEnum.PROJECT_DOC)
  const mutation = useApiMutation({
    ...projectsDocumentsUploadCreateMutation(),
    onSettled: invalidate,
  })
  return {
    upload: (files: File[], callbacks: Callbacks<ProjectDocument[]>) => {
      if (!projectId) return succeed(callbacks, [])
      allOf<string>(
        files.map((file) => (each) => put(file, projectId, each)),
        {
          onSuccess: (uploadIds) =>
            mutation.mutate({ body: { project_id: projectId, upload_ids: uploadIds } }, callbacks),
          onError: (error) => fail(callbacks, error),
        },
      )
    },
  }
}

/** An uploaded doc's file swapped for another: the new one put straight into the bucket, then taken in its place. */
export function useReplaceProjectDocFile(doc: { id: string; project: string }) {
  const invalidate = useInvalidateDocs()
  const put = useGrantedUpload(PurposeEnum.PROJECT_DOC)
  const mutation = useApiMutation({
    ...projectsDocumentsReplaceFileCreateMutation(),
    onSettled: invalidate,
  })
  return {
    replace: (file: File, callbacks: Callbacks<ProjectDocument>) =>
      put(file, doc.project, {
        onSuccess: (uploadId) => mutation.mutate({ path: { id: doc.id }, body: { upload_id: uploadId } }, callbacks),
        onError: (error) => fail(callbacks, error),
      }),
  }
}

export interface UpdateDocInput {
  docId: string
  title?: string
  summary?: string
  /** A doc's markdown. */
  body?: string
  /** Any other type's content, in the shape its type takes. */
  content?: Record<string, unknown>
  /** The byline's date (ISO day) and who it is by; null puts back when and by whom it was made. */
  datedOn?: string | null
  bylineUser?: number | null
  /** The typeface a doc is read in. */
  font?: DocumentFontEnum
}

/** PATCHes a document; `kind` is immutable server-side. What it saved is put in place as the doc at once; the lists
 *  read it again when the news of the save comes, so a save reads nothing twice. */
export function useUpdateProjectDoc() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateDocs()
  const mutation = useApiMutation({
    ...projectsDocumentsPartialUpdateMutation(),
    onSuccess: (saved) => queryClient.setQueryData(projectDocDetailQueryKey(saved.id), saved),
    onError: invalidate,
  })
  return {
    ...mutation,
    mutate: (
      { docId, title, summary, body, content, datedOn, bylineUser, font }: UpdateDocInput,
      callbacks?: Parameters<typeof mutation.mutate>[1],
    ) =>
      mutation.mutate(
        {
          path: { id: docId },
          body: { title, summary, body, content, dated_on: datedOn, byline_user: bylineUser, font },
        },
        callbacks,
      ),
  }
}

/** DELETEs a document. */
export function useDeleteProjectDoc() {
  const invalidate = useInvalidateDocs()
  const mutation = useApiMutation({
    ...projectsDocumentsDestroyMutation(),
    onSettled: invalidate,
  })
  return {
    ...mutation,
    mutate: (docId: string, callbacks?: Parameters<typeof mutation.mutate>[1]) =>
      mutation.mutate({ path: { id: docId } }, callbacks),
  }
}
