import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** What the group decides, in a line. */
  description: string
  children: ReactNode
}

/** One group of a service's settings: its name and what it decides, then its fields. */
export function ServiceSettingsGroup({ title, description, children }: Props) {
  return (
    <VStack as="section" align="stretch" spacing="md">
      <VStack align="stretch" spacing="xs">
        <Text fontSize="14px" fontWeight={600} color="ink">
          {title}
        </Text>
        <Text variant="muted" fontSize="13px">
          {description}
        </Text>
      </VStack>
      {children}
    </VStack>
  )
}
