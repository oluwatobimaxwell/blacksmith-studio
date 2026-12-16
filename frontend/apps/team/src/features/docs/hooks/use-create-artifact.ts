import { DocumentFormatEnum, ProjectDocumentKindEnum } from '@blacksmith/api'
import { useCreateProjectDoc } from '@blacksmith/common/queries/project-docs'

/** The title every new artifact starts with, until somebody names it. */
const NEW_ARTIFACT_TITLE = 'Untitled'

/** Makes a new, empty artifact of a type on a project at once, saved, and hands its id to `onCreated` to open it where
 *  it was made; with the type being made while it is. */
export function useCreateArtifact(projectId: string | undefined, onCreated: (docId: string) => void) {
  const create = useCreateProjectDoc()
  return {
    create: (format: DocumentFormatEnum = DocumentFormatEnum.DOC) => {
      if (!projectId) return
      const id = crypto.randomUUID()
      create.mutate(
        { projectId, id, kind: ProjectDocumentKindEnum.OTHER, format, title: NEW_ARTIFACT_TITLE },
        { onSuccess: () => onCreated(id) },
      )
    },
    isCreating: create.isPending,
    creating: create.isPending ? (create.variables?.body.format ?? DocumentFormatEnum.DOC) : null,
  }
}
