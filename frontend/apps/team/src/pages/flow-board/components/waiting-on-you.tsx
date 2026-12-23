import { VStack } from '@chakra-ui/react'
import { Surface, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useFlowApprove } from '../hooks/use-flow-approve'
import type { WaitOnYou } from '../utils'
import { WaitingOnYouRow } from './waiting-on-you-row'

/** The tickets that cannot move until the person does something, oldest first; one to accept is approved here.
 *  Nothing when none wait on them. */
export function WaitingOnYou({ waits, onOpen }: { waits: WaitOnYou[]; onOpen: (task: Task) => void }) {
  const approval = useFlowApprove()
  if (waits.length === 0) return null
  return (
    <Surface tone="paper" size="sm" borderWidth="1px" borderColor="border.subtle" borderRadius="lg" mb="md">
      <Text variant="eyebrow" color="ink.faint" px="sm" pt="xs" pb="2px">
        Waiting on you
      </Text>
      <VStack align="stretch" spacing="0">
        {waits.map((wait) => (
          <WaitingOnYouRow
            key={wait.task.id}
            wait={wait}
            onOpen={onOpen}
            onApprove={wait.reason === 'accept' ? approval.approve : undefined}
            isApproving={approval.approvingId === wait.task.id}
          />
        ))}
      </VStack>
      {approval.dialog}
    </Surface>
  )
}
