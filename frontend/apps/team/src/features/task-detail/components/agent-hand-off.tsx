import { Sparkles } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useTaskAgent } from '../hooks/use-task-agent'

interface Props {
  task: Task
  /** Once the agent is on it: where the work then is, its studio. */
  onAssigned: () => void
}

/** At the foot of a ticket's next step, while nobody is writing it: the other way forward, the agent writing it, then
 *  going where it does. */
export function AgentHandOff({ task, onAssigned }: Props) {
  const agent = useTaskAgent(task, onAssigned)
  return (
    <Flex
      align={{ base: 'flex-start', md: 'center' }}
      direction={{ base: 'column', md: 'row' }}
      gap="md"
      mt="md"
      pt="md"
      borderTopWidth="1px"
      borderColor="border.subtle"
    >
      <Text fontSize="13px" color="ink.muted" flex={1} minW={0}>
        Or let the agent write it.
      </Text>
      <Button
        variant="secondary"
        size="sm"
        leftIcon={<Sparkles size={13} aria-hidden />}
        onClick={agent.assign}
        isLoading={agent.isPending}
        flexShrink={0}
      >
        Start with the agent
      </Button>
    </Flex>
  )
}
