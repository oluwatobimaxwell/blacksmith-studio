import { createElement } from 'react'
import { MessagesSquare } from 'lucide-react'
import { BUILT_IN_APPS } from '../../apps/manifests'
import type { BuiltInPage, StudioKind } from '../../apps/types'
import { appTabsOf, type AppTab } from '../../apps/utils/app-tabs'

/** An outside app's tab, by its app's id: `acme.roadmap`. Built-in pages never have a dot. */
export type OutsidePage = `${string}.${string}`

/** A page Studio itself has: a built-in app's, or the chat this one started from, which stays core. */
export type CorePage = BuiltInPage | 'origin'

/** A page the studio opens as a tab: one Studio has, or an outside app's. */
export type StudioPage = CorePage | OutsidePage

export type StudioPageEntry = Omit<AppTab, 'value'> & { value: StudioPage }

/** Whether a page is an outside app's, which the workspace installed, rather than one Studio has. */
export const isOutsidePage = (page: string | null | undefined): page is OutsidePage => Boolean(page?.includes('.'))

const ORIGIN: StudioPageEntry = {
  value: 'origin',
  label: 'Your chat',
  hint: 'The chat this one started from',
  group: 'Work',
  icon: createElement(MessagesSquare, { size: 15, 'aria-hidden': true }),
  shows: ['session', 'task'],
  isUnlisted: true,
}

/** What the studio opens as tabs beside the chat: the chat it started from, then each app's tabs, in the order the work
 *  goes. Going live, the branch on an environment of its own, also has its own button in the bar. Which a studio
 *  offers goes by its kind (`studioPagesFor`). */
export const STUDIO_PAGES: readonly StudioPageEntry[] = [ORIGIN, ...BUILT_IN_APPS.flatMap(appTabsOf)]

/** The page a chat's view names; none for the chat alone, or one the studio does not have. */
export function studioPageOf(view: string | undefined): StudioPage | null {
  if (isOutsidePage(view)) return view
  return STUDIO_PAGES.find((page) => page.value === view)?.value ?? null
}

/** How a page opens in more than one tab at once; null for a page open once at most. */
export const repeatsOf = (page: StudioPage | null) => STUDIO_PAGES.find((each) => each.value === page)?.repeats ?? null

/** Whether a page's tab stays drawn, hidden, while another is shown: an outside app's, whose frame would load again from
 *  the start, or a built-in one that would lose something (`BuiltInTab['keepsLoaded']`). */
export const isKeptPage = (page: StudioPage | null): boolean =>
  isOutsidePage(page) || Boolean(STUDIO_PAGES.find((each) => each.value === page)?.keepsLoaded)

/** Whether the launcher and the "+" menu offer a page, rather than it opening only from elsewhere. */
export const isOffered = (page: Pick<StudioPageEntry, 'isUnlisted'>): boolean => !page.isUnlisted

/** The pages a studio of this kind offers, in the order the work goes. */
export function studioPagesFor(kind: StudioKind): readonly StudioPageEntry[] {
  return STUDIO_PAGES.filter((page) => page.shows.includes(kind))
}

/** Whether a studio of this kind shows a page. */
export const isShownIn = (page: StudioPage, kind: StudioKind) =>
  STUDIO_PAGES.some((each) => each.value === page && each.shows.includes(kind))

/** What a page is called, on its tab and over its own content. */
export const pageLabel = (page: StudioPage) => STUDIO_PAGES.find((each) => each.value === page)!.label
