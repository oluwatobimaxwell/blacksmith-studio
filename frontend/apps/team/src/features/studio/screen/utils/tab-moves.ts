import { EMPTY_STUDIO_VIEW, type StudioView } from '@/stores'
import { openTabsOf, tabAfterClosing } from './open-tabs'
import { sideAfterMove } from './studio-side'
import { repeatsOf, type StudioPage } from './studio-pages'
import { newTabKey, tabPageOf } from './tab-keys'
import { tabField, tabShowing } from './tab-showing'

/** The tabs a view has open, by key, the shown one among them. */
const tabsOf = (view: StudioView) => openTabsOf(view.tabs, view.page)

/** The fields a tab keeps of its own: those of a page open in more than one tab; none for any other. */
const ownOf = (key: string) => repeatsOf(tabPageOf(key))?.own ?? []

const pick = (view: Partial<StudioView>, fields: readonly (keyof StudioView)[]): Partial<StudioView> =>
  Object.fromEntries(fields.map((field) => [field, view[field]]))

/** `key` shown, '' for the chat alone, with `tabs` open: what the tab shown till now keeps of its own put by with it,
 *  unless it is `closing`, and what `key` kept brought back, or a fresh start for a new tab. */
function shown(view: StudioView, key: string, tabs: readonly string[], closing = ''): Partial<StudioView> {
  const current = view.page
  const tabViews = { ...view.tabViews }
  delete tabViews[closing]
  const keeps = current !== key && current !== closing && ownOf(current).length > 0
  if (keeps) tabViews[current] = pick(view, ownOf(current))
  const own = key && key !== current ? { ...pick(EMPTY_STUDIO_VIEW, ownOf(key)), ...tabViews[key] } : {}
  delete tabViews[key]
  const kept = keeps || closing in view.tabViews || key in view.tabViews ? { tabViews } : {}
  const listed = sameTabs(view.tabs, tabs) ? {} : { tabs }
  return { ...own, page: key, ...listed, ...kept }
}

const sameTabs = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key, at) => key === b[at])

/** The tab `page` opens in, given `more` of what it is to show: one already showing that, else one showing its list,
 *  the shown one first, else a new one; with nothing asked of it, the shown one or the last opened. A page open once at
 *  most has the one tab. */
function tabFor(view: StudioView, tabs: readonly string[], page: StudioPage, more: Partial<StudioView>): string {
  const copies = tabs.filter((key) => tabPageOf(key) === page)
  const repeats = repeatsOf(page)
  const wanted = repeats ? more[repeats.identity] : undefined
  const first = [view.page, ...copies].filter((key) => copies.includes(key))
  if (!repeats || wanted === undefined) return first[0] ?? copies.at(-1) ?? newTabKey(page, tabs)
  return (
    copies.find((key) => wanted && tabShowing(view, key) === wanted) ??
    first.find((key) => !tabShowing(view, key)) ??
    newTabKey(page, tabs)
  )
}

/** `next` shown with `more` of what it is to show, in the tab that suits it, opened beside the others when new; none for
 *  the chat alone, the tabs kept. A step picked in the chat is put away, and the tabs show. */
export function openTab(
  view: StudioView,
  next: StudioPage | null,
  more: Partial<StudioView> = {},
): Partial<StudioView> {
  const tabs = tabsOf(view)
  const key = next ? tabFor(view, tabs, next, more) : ''
  return {
    ...shown(view, key, key && !tabs.includes(key) ? [...tabs, key] : tabs),
    side: sideAfterMove(view.side),
    step: '',
    ...more,
  }
}

/** A new tab of `page`, beside the others, starting fresh. */
export function openNewTab(view: StudioView, page: StudioPage): Partial<StudioView> {
  const tabs = tabsOf(view)
  const key = newTabKey(page, tabs)
  return { ...shown(view, key, [...tabs, key]), side: sideAfterMove(view.side), step: '' }
}

/** The open tab `key` shown, as it was left. */
export function showTab(view: StudioView, key: string): Partial<StudioView> {
  return { ...shown(view, key, tabsOf(view)), side: sideAfterMove(view.side), step: '' }
}

/** `closing` shut, the one beside it shown when it was the one shown, and what it kept let go, an app's saved view
 *  and how its tab was shown with it. */
export function closeTab(view: StudioView, closing: string): Partial<StudioView> {
  const tabs = tabsOf(view)
  const rest = tabs.filter((key) => key !== closing)
  const { [closing]: _closed, ...appStates } = view.appStates
  const { [closing]: _closedView, ...appViews } = view.appViews
  const states = {
    ...(closing in view.appStates ? { appStates } : {}),
    ...(closing in view.appViews ? { appViews } : {}),
  }
  return {
    ...shown(view, tabAfterClosing(tabs, view.page, closing), rest, closing),
    ...states,
    side: sideAfterMove(view.side),
  }
}

/** `moving` put where `target` is, the tabs between them shifting over; the tab shown stays shown. */
export function moveTab(view: StudioView, moving: string, target: string): Partial<StudioView> {
  const tabs = tabsOf(view)
  const from = tabs.indexOf(moving)
  const to = tabs.indexOf(target)
  if (from < 0 || to < 0 || from === to) return {}
  const moved = [...tabs]
  moved.splice(to, 0, ...moved.splice(from, 1))
  return { tabs: moved }
}

/** The Code tab on the chat's own branch with a file open, at a line when given, or the tab alone for a folder; the
 *  diff picked elsewhere let go. */
export function openCode(view: StudioView, path: string | null, line?: number): Partial<StudioView> {
  return {
    ...openTab(view, 'code'),
    branch: '',
    diff: '',
    file: path ?? '',
    fileApp: '',
    line: path && line ? line : 0,
  }
}

/** The Code tab on a Studio app's code, its explorer turned to the app with no file open. */
export function openAppCode(view: StudioView, appId: string): Partial<StudioView> {
  return { ...openTab(view, 'code'), branch: '', diff: '', file: '', fileApp: appId, line: 0 }
}

/** The Changes tab on one of the chat's branches; '' for its own. */
export function openChanges(view: StudioView, branch: string): Partial<StudioView> {
  return openTab(view, 'changes', { branch })
}

/** The Code tab with the cursor in its explorer's search. */
export function openCodeSearch(view: StudioView): Partial<StudioView> {
  return { ...openTab(view, 'code'), focusSearch: true }
}

/** `page` shown with `more`, in the tab of it whose `field` already holds `value`, else in a new one. */
export function openTabHolding(
  view: StudioView,
  page: StudioPage,
  field: keyof StudioView,
  value: string,
  more: Partial<StudioView>,
): Partial<StudioView> {
  const tabs = tabsOf(view)
  const key = tabs.find((each) => tabPageOf(each) === page && tabField(view, each, field) === value)
  return { ...(key ? showTab(view, key) : openNewTab(view, page)), ...more }
}
