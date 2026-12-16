import type { ProjectDocument } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { isUploadedFile } from '../utils/is-uploaded-file'
import { useDocFileReplace } from './use-doc-file-replace'
import { useDocManagement } from './use-doc-management'

interface Args {
  doc: ProjectDocument
  onDeleted: () => void
  /** Opens a written doc to edit somewhere of the app's own, in place of the editor modal. */
  onEdit?: () => void
}

/** What can be done to a doc, wherever it is offered: edit a written one, replace an uploaded one's file, or delete
 *  either once confirmed. */
export function useDocActions({ doc, onDeleted, onEdit }: Args) {
  const management = useDocManagement({ doc, onDeleted })
  const replaceDialog = useDisclosure()
  return {
    doc,
    isFile: isUploadedFile(doc),
    management,
    replaceDialog,
    replaceFile: useDocFileReplace(doc),
    edit: onEdit ?? management.editModal.onOpen,
  }
}

export type DocActions = ReturnType<typeof useDocActions>
