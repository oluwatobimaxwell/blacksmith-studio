import { Flex } from '@chakra-ui/react'
import { Text, TypingIndicator, WorkingAvatar } from '@blacksmith/ui-kit'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import { useThinkingLine } from '../hooks/use-thinking-line'

/** The teammate about to read what the developer just wrote, until its turn starts. */
export function ReadingRow({ person }: { person: StudioPerson }) {
  const line = useThinkingLine(person.name)

  return (
    <Flex gap="md" align="center" aria-live="polite">
      <WorkingAvatar name={person.name} src={agentMarkSrc(person.avatarUrl ?? undefined, true)} size="sm" isWorking />
      <Flex align="center" gap="sm" minW={0}>
        <Text fontSize="13px" color="ink.muted">
          {line}
        </Text>
        <TypingIndicator size="sm" />
      </Flex>
    </Flex>
  )
}
