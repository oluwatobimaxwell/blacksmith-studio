import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'

/** A line of an inner sidebar in place of its rows: why there are none. */
export function InnerSidebarNote({ children }: { children: ReactNode }) {
  return (
    <Text fontSize="12.5px" color="ink.faint" px="sm">
      {children}
    </Text>
  )
}
