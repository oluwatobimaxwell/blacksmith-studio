import type { ReactNode } from 'react'

/** A tab an app adds to the project info panel, after the project's own. */
export type { IdTab as ProjectInfoTab } from '../id-tabs'

/** An app's own side panel, opened from either view, in the home's one detail slot. */
export interface ProjectHomePanel {
  isOpen: boolean
  onClose: () => void
  header: ReactNode
  content: ReactNode
  /** Where the panel's width is remembered. */
  persistWidthKey: string
}
