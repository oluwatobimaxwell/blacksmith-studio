import type { ProjectDocument } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { isUploadedFile } from '../utils/is-uploaded-file'
import { useDocFileReplace } from './use-doc-file-replace'
import { useDocManagement } from './use-doc-management'

interface Args {
  doc: ProjectDocument
  onDeleted: () => void
}

/** What can be done to a doc, wherever it is offered: replace an uploaded one's file, or delete it once confirmed. */
export function useDocActions({ doc, onDeleted }: Args) {
  const management = useDocManagement({ doc, onDeleted })
  const replaceDialog = useDisclosure()
  return {
    doc,
    isFile: isUploadedFile(doc),
    management,
    replaceDialog,
    replaceFile: useDocFileReplace(doc),
  }
}

export type DocActions = ReturnType<typeof useDocActions>
