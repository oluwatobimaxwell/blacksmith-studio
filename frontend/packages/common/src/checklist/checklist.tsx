import { CircleCheck, CircleDashed } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { ChecklistItem } from './checklist-item'

/** What something needs before it can be used, each met or not, and what to do about one that is not. */
export function Checklist({ checks }: { checks: ChecklistItem[] }) {
  return (
    <VStack align="stretch" spacing="sm">
      {checks.map((check) => (
        <Flex key={check.label} gap="sm" align="flex-start">
          <Flex color={check.isMet ? 'success' : 'ink.faint'} pt="1px" flexShrink={0}>
            {check.isMet ? <CircleCheck size={16} aria-hidden /> : <CircleDashed size={16} aria-hidden />}
          </Flex>
          <Flex direction="column" gap="2px" minW={0}>
            <Text fontSize="13px" color={check.isMet ? 'ink' : 'ink.muted'}>
              {check.label}
            </Text>
            {!check.isMet && (
              <Text fontSize="12px" color="ink.faint">
                {check.fix}
              </Text>
            )}
          </Flex>
        </Flex>
      ))}
    </VStack>
  )
}
