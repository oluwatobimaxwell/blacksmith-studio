import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** Short points about a step, each behind a small dot. Nothing when there are none. */
export function WizardTips({ tips }: { tips?: ReactNode[] }) {
  if (!tips || tips.length === 0) return null
  return (
    <VStack align="flex-start" spacing="sm" w="full">
      {tips.map((tip, index) => (
        <HStack key={index} spacing="md" align="flex-start">
          <Box mt="9px" w="3px" h="3px" borderRadius="full" bg="ink.faint" flexShrink={0} />
          <Text variant="muted">{tip}</Text>
        </HStack>
      ))}
    </VStack>
  )
}
