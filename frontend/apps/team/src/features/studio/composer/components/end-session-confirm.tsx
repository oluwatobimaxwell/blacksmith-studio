import { ConfirmModal } from '@blacksmith/ui-kit'
import type { RunControls } from '../../run/hooks/use-run-controls'

interface Props {
  controls: RunControls
  teammateName: string
}

/** Asks before the open session ends and its sandbox is freed. */
export function EndSessionConfirm({ controls, teammateName }: Props) {
  return (
    <ConfirmModal
      isOpen={controls.confirmEnd.isOpen}
      onClose={controls.confirmEnd.onClose}
      onConfirm={controls.endSession}
      isLoading={controls.isEnding}
      title={`End the session with ${teammateName}?`}
      description="Any changes not yet pushed are saved to the ticket's branch, and the agent computer is freed. Your next message starts a new session."
      confirmLabel="End session"
    />
  )
}
