import { isOutsidePage, type OutsidePage } from './studio-pages'
import { tabPageOf } from './tab-keys'

/** The tabs open beside the chat, by key: those listed, then the one shown, each once, leaving out what the studio does
 *  not have, an outside app's included once the project no longer has it (`hasApp`). */
export function openTabsOf(
  listed: readonly string[],
  shown: string,
  hasApp: (page: OutsidePage) => boolean = () => true,
): string[] {
  const isOpen = (page: ReturnType<typeof tabPageOf>) => page !== null && (!isOutsidePage(page) || hasApp(page))
  return [...new Set([...listed, shown].filter((key) => isOpen(tabPageOf(key))))]
}

/** The tab to show once `closing` shuts: the shown one stays, unless it is the one closing, when the tab before it
 *  does, or the one after; none once the last shuts. */
export function tabAfterClosing(tabs: readonly string[], shown: string, closing: string): string {
  if (shown !== closing) return shown
  const at = tabs.indexOf(closing)
  return tabs[at - 1] ?? tabs[at + 1] ?? ''
}
