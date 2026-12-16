import { ConfirmModal } from '@blacksmith/ui-kit'
import { AddVariableModal } from '../../../../variables/components/add-variable-modal'
import { EditVariableModal } from '../../../../variables/components/edit-variable-modal'
import { ImportVariablesModal } from '../../../../variables/components/import-variables-modal'
import type { VariableSetEditorModel } from '../hooks/use-variable-set-editor'

/** A set's dialogs: adding one, changing one, importing a `.env`, and confirming a removal. */
export function VariableSetDialogs({ set }: { set: VariableSetEditorModel }) {
  return (
    <>
      <AddVariableModal form={set.addForm} isOpen={set.adder.isOpen} onClose={set.adder.onClose} />
      <EditVariableModal edit={set.editForm} variable={set.editing} onClose={set.stopEditing} />
      <ImportVariablesModal importer={set.importForm} isOpen={set.importer.isOpen} onClose={set.importer.onClose} />
      <ConfirmModal
        isOpen={!!set.removing}
        onClose={set.cancelRemove}
        onConfirm={set.confirmRemove}
        title={`Remove ${set.removing?.key ?? 'this variable'}?`}
        description={set.removingLine}
        confirmLabel="Remove"
        cancelLabel="Keep"
        intent="danger"
        isLoading={set.isRemoving}
      />
    </>
  )
}
