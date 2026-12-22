import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  icon: ReactNode
  tone: 'danger' | 'muted'
  items: readonly string[]
}

/** A short list of what removing something does, each line marked. */
export function RemovalList({ title, icon, tone, items }: Props) {
  return (
    <VStack align="stretch" spacing="xs">
      <Text fontSize="13px" fontWeight={500} color="ink.muted">
        {title}
      </Text>
      {items.map((item) => (
        <HStack key={item} spacing="sm" align="flex-start">
          <Box color={tone === 'danger' ? 'danger' : 'ink.faint'} pt="3px" flexShrink={0}>
            {icon}
          </Box>
          <Text fontSize="13px" color="ink">
            {item}
          </Text>
        </HStack>
      ))}
    </VStack>
  )
}
