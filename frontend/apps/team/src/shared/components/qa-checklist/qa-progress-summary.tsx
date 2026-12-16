import { ListChecks } from 'lucide-react'
import { Center, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { TaskQaChecklist } from './hooks/use-task-qa-checklist'
import { QaProgressBar } from './qa-progress-bar'
import { qaTally } from './utils'

/** "Test cases", how far they have got, and a bar of it in three parts: passed, failed, and still to test. */
export function QaProgressSummary({ progress }: { progress: TaskQaChecklist['progress'] }) {
  return (
    <Flex direction="column" gap="sm" w="full">
      <Flex align="center" gap="md">
        <Center boxSize="28px" borderRadius="md" bg="surface.raised" color="ink.subtle" flexShrink={0}>
          <ListChecks size={14} aria-hidden />
        </Center>
        <Flex direction="column" flex={1} minW={0}>
          <Text fontSize="13px" fontWeight={600} color="ink">
            Test cases
          </Text>
          <Text fontSize="11.5px" color="ink.muted" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {qaTally(progress)}
          </Text>
        </Flex>
      </Flex>
      <QaProgressBar progress={progress} />
    </Flex>
  )
}
