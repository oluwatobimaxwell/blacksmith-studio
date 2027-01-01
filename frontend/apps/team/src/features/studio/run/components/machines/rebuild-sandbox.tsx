import { RotateCcw } from 'lucide-react'
import { Button, ConfirmModal, Flex, Text } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import { useSandboxRebuild } from '../../hooks/use-sandbox-rebuild'

interface Props {
  target: ChatTarget
  /** Closes the machine's details once the rebuild is asked for. */
  onDone: () => void
}

/** At the foot of the machine's details: throw this sandbox away and start a fresh one, once confirmed. For when the
 *  teammate cannot do something it should, such as reach GitHub after it was reconnected. */
export function RebuildSandbox({ target, onDone }: Props) {
  const rebuild = useSandboxRebuild(target, onDone)
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="md"
      wrap="wrap"
      pt="md"
      borderTop="1px solid"
      borderColor="border.subtle"
    >
      <Text fontSize="12.5px" color="ink.muted" flex="1 1 240px">
        Something not working in here? Swap this agent computer for a fresh one.
      </Text>
      <Button
        variant="secondary"
        size="sm"
        leftIcon={<RotateCcw size={14} aria-hidden />}
        onClick={rebuild.confirm.onOpen}
      >
        Rebuild computer
      </Button>
      <ConfirmModal
        isOpen={rebuild.confirm.isOpen}
        onClose={rebuild.confirm.onClose}
        onConfirm={rebuild.rebuild}
        isLoading={rebuild.isRebuilding}
        title="Rebuild the agent computer?"
        description="Anything the agent changed is pushed to the ticket's branch first. Then this agent computer is thrown away and a fresh one starts, with your GitHub access as it is now. The conversation carries on."
        confirmLabel="Rebuild"
      />
    </Flex>
  )
}
