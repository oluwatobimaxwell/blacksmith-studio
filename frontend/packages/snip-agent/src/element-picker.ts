import { createPickHighlight } from './pick-highlight'

interface Handlers {
  onPicked: (element: Element) => void
  onCancelled: () => void
}

/** A pointer press the page must not see while an element is picked: it would follow a link or focus a field. */
const SWALLOWED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'contextmenu', 'auxclick'] as const

/**
 * Picking an element on the page: the one under the pointer is outlined, a click picks it, and Escape gives up. The
 * page sees none of the presses meanwhile. Listening comes first, in the capture phase, so the page's own handlers do
 * not get there before. Returns how to stop, which takes the outline away.
 */
export function startElementPicker(page: Window, { onPicked, onCancelled }: Handlers): () => void {
  const doc = page.document
  const highlight = createPickHighlight(doc)
  let hovered: Element | null = null

  const show = (element: Element | null) => {
    hovered = element
    if (!element) return highlight.hide()
    const box = element.getBoundingClientRect()
    highlight.show(box, `${element.tagName.toLowerCase()} ${Math.round(box.width)}×${Math.round(box.height)}`)
  }
  const onMove = (event: PointerEvent) => show(doc.elementFromPoint(event.clientX, event.clientY))
  const swallow = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  const onClick = (event: MouseEvent) => {
    swallow(event)
    const picked = doc.elementFromPoint(event.clientX, event.clientY) ?? hovered
    if (!picked) return
    stop()
    onPicked(picked)
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    swallow(event)
    stop()
    onCancelled()
  }
  const onScroll = () => show(hovered)

  const options = { capture: true, passive: false }
  page.addEventListener('pointermove', onMove, options)
  page.addEventListener('click', onClick, options)
  page.addEventListener('keydown', onKey, options)
  page.addEventListener('scroll', onScroll, { capture: true, passive: true })
  SWALLOWED.forEach((type) => page.addEventListener(type, swallow, options))

  let stopped = false
  function stop() {
    if (stopped) return
    stopped = true
    page.removeEventListener('pointermove', onMove, options)
    page.removeEventListener('click', onClick, options)
    page.removeEventListener('keydown', onKey, options)
    page.removeEventListener('scroll', onScroll, { capture: true })
    SWALLOWED.forEach((type) => page.removeEventListener(type, swallow, options))
    highlight.remove()
  }
  return stop
}
