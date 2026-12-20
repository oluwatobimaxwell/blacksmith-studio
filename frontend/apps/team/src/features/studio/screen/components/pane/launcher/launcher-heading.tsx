import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** A part of the launcher's name, small and quiet above it, with a control at the end of its line when it has one. */
export function LauncherHeading({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <Flex align="center" justify="space-between" px="sm" pb="xs" minH="20px">
      <Text fontSize="12px" fontWeight="medium" color="ink.faint">
        {children}
      </Text>
      {action}
    </Flex>
  )
}
