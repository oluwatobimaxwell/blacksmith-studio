import { ConfirmModal, Text } from '@blacksmith/ui-kit'
import { VStack } from '@chakra-ui/react'
import type { SandboxEntry } from '../utils'

interface Props {
  entry: SandboxEntry | null
  isStopping: boolean
  onStop: () => void
  onKeep: () => void
}

/** Before freeing a sandbox an agent works in: what stopping its turn does, and what it keeps. */
export function StopTurnConfirm({ entry, isStopping, onStop, onKeep }: Props) {
  const who = entry?.sandbox.agent_name || 'The agent'
  return (
    <ConfirmModal
      isOpen={entry !== null}
      onClose={onKeep}
      onConfirm={onStop}
      isLoading={isStopping}
      intent="danger"
      title={`Stop ${who}'s turn to free this agent computer?`}
      confirmLabel="Stop and free"
      cancelLabel="Keep it working"
      description={
        <VStack align="stretch" spacing="sm">
          <Text variant="body">
            {who} is working in “{entry?.title}”{entry?.sandbox.owner_name ? ` for ${entry.sandbox.owner_name}` : ''}.
            Freeing it ends that turn the way Stop does:
          </Text>
          <Text variant="muted">
            • The reply ends where it is; anything it was about to do is not done.
            <br />• What it changed so far is pushed to its branch, so no work is lost.
            <br />• The computer then goes to the turn that has waited longest.
            <br />• The chat carries on with its next message, on a fresh agent computer if it needs one.
          </Text>
        </VStack>
      }
    />
  )
}
