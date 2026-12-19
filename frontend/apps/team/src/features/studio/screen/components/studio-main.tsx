import type { ReactNode } from 'react'
import { BUILT_IN_SCREENS, type StudioTabContext } from '../../apps/utils/built-in-screens'
import { isOutsidePage, isShownIn, type StudioPage } from '../utils/studio-pages'

type Props = StudioTabContext & {
  page: StudioPage
  /** The chat this one started from, for its own tab; none when it started on its own. */
  origin?: ReactNode
}

/** The page of the tab open beside the chat: the chat it started from, or a built-in app's tab where its app shows.
 *  Outside apps' tabs are drawn by the pane, kept loaded (`KeptAppTabs`). */
export function StudioMain({ page, origin = null, ...context }: Props) {
  if (isOutsidePage(page) || !isShownIn(page, context.subject.kind)) return null
  return page === 'origin' ? origin : BUILT_IN_SCREENS[page](context)
}
