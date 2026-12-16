import { ConfirmModal } from '@blacksmith/ui-kit'
import type { MachineEdits } from '../hooks/use-machine-edits'
import { RenameDialog } from './rename-dialog'

/** Renaming a server, and removing it once confirmed, saying when another manager becomes the main server first: for
 *  wherever a server is managed, its page or its drawer. */
export function MachineEditDialogs({ edits }: { edits: MachineEdits }) {
  return (
    <>
      <RenameDialog rename={edits} title="Rename the server" />
      <ConfirmModal
        isOpen={edits.removing !== null}
        onClose={edits.cancelRemove}
        onConfirm={edits.confirmRemove}
        isLoading={edits.isRemoving}
        title={`Remove ${edits.removing?.name ?? 'the machine'}?`}
        description={
          edits.isHandingOver
            ? 'Its deploys run here, so another manager becomes the main server first: services with data stop while they are copied there. Then it leaves the workspace.'
            : 'It leaves the workspace, and our software is taken off the server. Link it again any time with a new command.'
        }
        confirmLabel="Remove"
        intent="danger"
      />
    </>
  )
}
