import { ConfirmModal } from '@blacksmith/ui-kit'
import { FileUploadDialog } from '../../../file-upload'
import type { DocActions } from '../../hooks/use-doc-actions'
import { DocEditorModal } from './doc-editor-modal'
import { useDocWords } from '../../words'

/** The dialogs a doc's actions open: its file replaced, its text edited in the editor modal, or its delete confirmed. */
export function DocActionDialogs({ actions }: { actions: DocActions }) {
  const { doc, management } = actions
  const words = useDocWords()
  return (
    <>
      {actions.isFile ? (
        <FileUploadDialog
          isOpen={actions.replaceDialog.isOpen}
          onClose={actions.replaceDialog.onClose}
          title="Replace file"
          description={`It takes the place of ${doc.original_name}. The ${words.doc} stays where it is.`}
          submitLabel="Replace file"
          onUpload={actions.replaceFile}
        />
      ) : (
        <DocEditorModal
          isOpen={management.editModal.isOpen}
          onClose={management.editModal.onClose}
          projectId={doc.project}
          doc={doc}
        />
      )}
      <ConfirmModal
        isOpen={management.confirmDelete.isOpen}
        onClose={management.confirmDelete.onClose}
        onConfirm={management.remove}
        isLoading={management.isDeleting}
        intent="danger"
        title={`Delete this ${words.document}?`}
        description={`The ${words.document} will be removed for the whole team. If it's a canonical slot your agents may draft a fresh one later.`}
        confirmLabel={`Delete ${words.document}`}
      />
    </>
  )
}
