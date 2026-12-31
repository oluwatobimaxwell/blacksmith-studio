import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** Beside the title, such as a "Coming soon" badge. */
  mark?: ReactNode
  body: string
  children?: ReactNode
}

/** One way to get more sandboxes: what it is called, a line on it, and what it takes. */
export function SandboxWay({ title, mark, body, children }: Props) {
  return (
    <VStack align="stretch" spacing="sm">
      <Box>
        <HStack spacing="sm">
          <Text fontSize="14px" fontWeight={500} color="ink">
            {title}
          </Text>
          {mark}
        </HStack>
        <Text fontSize="14px" color="ink.muted" mt="2px">
          {body}
        </Text>
      </Box>
      {children}
    </VStack>
  )
}
