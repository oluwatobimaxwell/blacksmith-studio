import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** The name over one of the explorer's trees, the repository's or an app's, shown once the chat works on an app. */
export function CodeTreeHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Flex align="center" gap="xs" px="xs" pt="md" pb="xxs" color="ink.muted">
      {icon}
      <Text variant="eyebrow" noOfLines={1}>
        {children}
      </Text>
    </Flex>
  )
}
