import type { ReactNode } from 'react'
import type { SplitScreenProps } from '@blacksmith/ui-kit'

/** A panel beside a full-window flow, at its full height: a helper to talk to while going through it. */
export interface SidePanel {
  isOpen: boolean
  onClose: () => void
  /** Beside its close, lined up with the flow's own header. */
  header: ReactNode
  content: ReactNode
  width?: SplitScreenProps['rightWidth']
  /** Remembers a width dragged to, under this key. */
  persistWidthKey?: string
}
