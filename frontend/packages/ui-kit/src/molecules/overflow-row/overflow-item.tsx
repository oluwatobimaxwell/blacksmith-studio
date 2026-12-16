import type { ReactNode } from 'react'

export interface OverflowItemProps {
  children: ReactNode
  /** Stays in the row, where it stands, while there is room for anything: the others go behind the button first. */
  isPinned?: boolean
}

/** An item of an `OverflowRow` that says how it gives up its place. */
export function OverflowItem({ children }: OverflowItemProps) {
  return <>{children}</>
}
