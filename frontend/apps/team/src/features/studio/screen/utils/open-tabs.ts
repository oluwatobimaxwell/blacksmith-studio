import { tabPageOf } from './tab-keys'

/** The tabs open beside the chat, by key: those listed, then the one shown, each once, leaving out what the studio does
 *  not have. */
export function openTabsOf(listed: readonly string[], shown: string): string[] {
  return [...new Set([...listed, shown].filter((key) => tabPageOf(key) !== null))]
}

/** The tab to show once `closing` shuts: the shown one stays, unless it is the one closing, when the tab before it
 *  does, or the one after; none once the last shuts. */
export function tabAfterClosing(tabs: readonly string[], shown: string, closing: string): string {
  if (shown !== closing) return shown
  const at = tabs.indexOf(closing)
  return tabs[at - 1] ?? tabs[at + 1] ?? ''
}
