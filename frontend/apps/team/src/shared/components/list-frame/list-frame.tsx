import type { ReactNode } from 'react'
import { Surface } from '@blacksmith/ui-kit'

/** The frame around a list's folding groups, as the task list and the review table draw it. */
export function ListFrame({ children }: { children: ReactNode }) {
  return (
    <Surface p={0} borderRadius="xl" overflow="hidden">
      {children}
    </Surface>
  )
}
