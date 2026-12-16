import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  description?: string
  children: ReactNode
}

/** One part of the Connectors page, under its own small heading. */
export function ConnectorsGroup({ title, description, children }: Props) {
  return (
    <VStack align="stretch" spacing="sm">
      <VStack align="stretch" spacing="2px">
        <Text variant="eyebrow" color="ink.faint">
          {title}
        </Text>
        {description && (
          <Text fontSize="12.5px" color="ink.muted">
            {description}
          </Text>
        )}
      </VStack>
      {children}
    </VStack>
  )
}
