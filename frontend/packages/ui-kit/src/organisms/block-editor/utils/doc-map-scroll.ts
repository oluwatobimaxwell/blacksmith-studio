/** How far below the top of the view a heading counts as the one being read. */
const READING_LINE_PX = 96

/** A block of the editor inside the scrolling view, by its id. */
export function blockElement(view: HTMLElement, id: string): HTMLElement | null {
  return view.querySelector<HTMLElement>(`[data-node-type="blockContainer"][data-id="${CSS.escape(id)}"]`)
}

/** Where something in the scrolling view (an element, or a range of its text) sits, from the view's top. `viewTop`
 *  saves reading the view's own box again when placing many. */
export function offsetInView(
  view: HTMLElement,
  item: { getBoundingClientRect: () => DOMRect },
  viewTop = view.getBoundingClientRect().top,
): number {
  return item.getBoundingClientRect().top - viewTop + view.scrollTop
}

/** The heading being read: the last one above the reading line, or the last of all once the view is at its end. */
export function headingBeingRead(view: HTMLElement, ids: string[]): string | null {
  if (ids.length === 0) return null
  if (view.scrollTop + view.clientHeight >= view.scrollHeight - 4) return ids[ids.length - 1] ?? null
  const viewTop = view.getBoundingClientRect().top
  let current: string | null = null
  for (const id of ids) {
    const element = blockElement(view, id)
    if (!element) continue
    if (offsetInView(view, element, viewTop) - view.scrollTop > READING_LINE_PX) break
    current = id
  }
  return current
}
