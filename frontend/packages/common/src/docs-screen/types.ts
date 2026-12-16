import type { ReactElement } from 'react'

/** One kind of artifact the New button can start: in the team app, a doc or a page. */
export interface DocsWriteChoice {
  label: string
  icon: ReactElement
  onClick: () => void
}
