import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** One titled part of a machine's details. */
export function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <VStack align="stretch" spacing="sm">
      <Text variant="eyebrow" color="ink.faint">
        {title}
      </Text>
      {children}
    </VStack>
  )
}
