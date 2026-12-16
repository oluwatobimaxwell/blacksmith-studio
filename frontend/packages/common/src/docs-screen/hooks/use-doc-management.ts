import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { parseApiError, type ProjectDocument } from '@blacksmith/api'
import { useDeleteProjectDoc } from '../../queries/project-docs'
import { useDocWords } from '../words'

interface UseDocManagementArgs {
  doc: ProjectDocument
  /** Called after a successful delete so the page can navigate away. */
  onDeleted: () => void
}

/**
 * Detail-page management lifecycle: the edit modal toggle and the
 * delete mutation + confirmation. Editing itself (the draft + save)
 * lives in `DocEditorModal`; this keeps the page thin.
 */
export function useDocManagement({ doc, onDeleted }: UseDocManagementArgs) {
  const toast = useToast()
  const words = useDocWords()
  const del = useDeleteProjectDoc()
  const editModal = useDisclosure()
  const confirmDelete = useDisclosure()

  const remove = () => {
    del.mutate(doc.id, {
      onSuccess: () => {
        toast({ intent: 'success', title: `${words.Document} deleted` })
        confirmDelete.onClose()
        onDeleted()
      },
      onError: (err) => {
        toast({
          intent: 'danger',
          title: "Couldn't delete",
          description: parseApiError(err).message,
        })
        confirmDelete.onClose()
      },
    })
  }

  return {
    editModal,
    confirmDelete,
    remove,
    isDeleting: del.isPending,
  }
}
