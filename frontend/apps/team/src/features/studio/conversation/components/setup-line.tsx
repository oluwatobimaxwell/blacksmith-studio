import { Clock } from 'lucide-react'
import { Button, Flex, Spinner, Text } from '@blacksmith/ui-kit'
import type { RunWaiting } from '../utils/run-waiting'

interface Props {
  /** Why it has not started, when it waits for a machine; null while the sandbox is prepared. */
  waiting: RunWaiting | null
}

/** The session being set up: one muted line until the teammate can start answering. Waiting
 *  for a machine, it says why and offers to ask again now. */
export function SetupLine({ waiting }: Props) {
  return (
    <Flex align="center" gap="sm" color="ink.muted" role="status" wrap="wrap">
      {waiting ? <Clock size={13} aria-hidden /> : <Spinner size="xs" thickness="1.5px" />}
      <Text fontSize="12.5px" color="ink.muted">
        {waiting?.reason || 'Setting up the sandbox…'}
      </Text>
      {waiting?.onTryAgain && (
        <Button size="xs" variant="subtle" isLoading={waiting.isTryingAgain} onClick={waiting.onTryAgain}>
          Try again
        </Button>
      )}
    </Flex>
  )
}
