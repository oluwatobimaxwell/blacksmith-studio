import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'

/** In a folding group with nothing in it: one plain line saying so. */
export function FoldingGroupEmpty({ children }: { children: ReactNode }) {
  return (
    <Text py="sm" fontSize="14px" color="ink.muted">
      {children}
    </Text>
  )
}
