import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** Its place in the steps; none for a note beside them. */
  number?: number
  title: string
  children: ReactNode
}

/** One step of the snip script's setup: its number, what to do, and how. */
export function SnipSetupStep({ number, title, children }: Props) {
  return (
    <VStack align="stretch" spacing="xs">
      <Flex align="center" gap="sm">
        {number !== undefined && (
          <Flex
            boxSize="20px"
            align="center"
            justify="center"
            borderRadius="full"
            bg="surface.subtle"
            fontSize="11px"
            fontWeight={600}
            color="ink.muted"
            flexShrink={0}
          >
            {number}
          </Flex>
        )}
        <Text fontSize="13px" fontWeight={600}>
          {title}
        </Text>
      </Flex>
      {children}
    </VStack>
  )
}
