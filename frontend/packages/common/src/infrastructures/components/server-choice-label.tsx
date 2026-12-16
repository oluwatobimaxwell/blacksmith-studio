import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ServerChoice } from '../utils/server-choices'

/** Servers linked already, in the Add a server menu: their names, and which environments use them. */
export function ServerChoiceLabel({ choice }: { choice: ServerChoice }) {
  return (
    <VStack align="flex-start" spacing="2px" maxW="280px">
      <Text fontSize="13px" fontWeight={500} noOfLines={1}>
        {choice.servers}
      </Text>
      <Text fontSize="12px" color="ink.muted" noOfLines={1}>
        {choice.usedBy}
      </Text>
    </VStack>
  )
}
