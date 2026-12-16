import { SprintPickerModal } from '@/shared/components/sprint-picker-modal'
import type { FixActionsApi } from '../hooks'

/** Where the fix tickets being written go: the backlog unless the reader picks a sprint. */
export function FixTicketPicker({ actions }: { actions: FixActionsApi }) {
  return (
    <SprintPickerModal
      {...actions.picker}
      defaultTo="backlog"
      helper="The backlog waits for a sprint; a sprint puts it in front of the team now."
      isPicking={actions.isWriting}
    />
  )
}
