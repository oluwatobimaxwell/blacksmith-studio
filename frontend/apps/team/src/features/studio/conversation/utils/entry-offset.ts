/** How far down a scroller's content one of its chat entries starts, or null when it is not drawn there. */
export function entryOffset(scroller: HTMLElement, id: string): number | null {
  const entry = scroller.querySelector<HTMLElement>(`[data-entry-id="${CSS.escape(id)}"]`)
  if (!entry) return null
  return entry.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
}
