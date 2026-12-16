import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { CheckItem } from '../utils/check-state'
import { CheckStatusMark } from './check-status-mark'

/** Checks as rows edge to edge in a card: the mark, what is checked, and what it means. */
export function CheckList({ checks }: { checks: readonly CheckItem[] }) {
  return (
    <>
      {checks.map((check, index) => (
        <Flex
          key={check.key}
          align="flex-start"
          gap="md"
          px="lg"
          py="md"
          borderTop={index === 0 ? '1px solid' : 'none'}
          borderBottom={index === checks.length - 1 ? 'none' : '1px solid'}
          borderColor="border.subtle"
        >
          <CheckStatusMark status={check.status} />
          <VStack align="flex-start" spacing="xs" flex={1} minW={0}>
            <Text fontSize="13px" color={check.status === 'ok' ? 'ink' : 'ink.muted'} fontWeight="medium">
              {check.label}
            </Text>
            <Text fontSize="12px" color="ink.muted">
              {check.description}
            </Text>
          </VStack>
        </Flex>
      ))}
    </>
  )
}
