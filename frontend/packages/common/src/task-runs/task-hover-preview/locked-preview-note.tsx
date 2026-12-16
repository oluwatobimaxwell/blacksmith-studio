import { Lock } from 'lucide-react'
import { Center, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { TASK_LOCK } from '../../utils'

/** In place of a locked task's brief: that it opens later, and why, as the task page says it. */
export function LockedPreviewNote() {
  return (
    <Flex gap="sm" align="flex-start">
      <Center boxSize="28px" borderRadius="md" bg="surface.subtle" color="ink.muted" flexShrink={0}>
        <Lock size={14} aria-hidden />
      </Center>
      <Flex direction="column" gap="2px" minW={0}>
        <Text fontSize="13px" fontWeight={600} color="ink">
          {TASK_LOCK.title}
        </Text>
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
          {TASK_LOCK.body}
        </Text>
      </Flex>
    </Flex>
  )
}
