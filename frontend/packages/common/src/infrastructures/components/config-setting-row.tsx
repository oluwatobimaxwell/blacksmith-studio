import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  description: string
  children: ReactNode
}

/** One setting in a card's list: what it is and what it does on the left, how it is set on the right. On a phone the
 *  two stack. */
export function ConfigSettingRow({ title, description, children }: Props) {
  return (
    <HStack
      spacing="lg"
      px="lg"
      py="md"
      align={{ base: 'stretch', md: 'center' }}
      flexDirection={{ base: 'column', md: 'row' }}
    >
      <VStack align="stretch" spacing="2px" flex={1} minW={0}>
        <Text fontSize="13px" fontWeight={500} color="ink">
          {title}
        </Text>
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
          {description}
        </Text>
      </VStack>
      <Box flexShrink={0} w={{ base: 'full', md: 'auto' }}>
        {children}
      </Box>
    </HStack>
  )
}
