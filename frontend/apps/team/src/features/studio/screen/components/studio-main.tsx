import type { ReactNode } from 'react'
import { BUILT_IN_SCREENS, type StudioTabContext } from '../../apps/utils/built-in-screens'
import { OutsideAppTab } from '../../apps/components/outside-app-tab'
import { isOutsidePage, isShownIn, type StudioPage } from '../utils/studio-pages'

type Props = StudioTabContext & {
  page: StudioPage
  /** The chat this one started from, for its own tab; none when it started on its own. */
  origin?: ReactNode
}

/** The page of the tab open beside the chat: the chat it started from, or an app's tab where its app shows. */
export function StudioMain({ page, origin = null, ...context }: Props) {
  if (isOutsidePage(page)) return <OutsideAppTab page={page} subject={context.subject} work={context.work} />
  if (!isShownIn(page, context.subject.kind)) return null
  return page === 'origin' ? origin : BUILT_IN_SCREENS[page](context)
}
