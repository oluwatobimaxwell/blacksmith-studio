import type { SnipArea } from './protocol'

/** The element a selector finds on the page; null for none, or for a selector the page cannot read. */
function found(page: Window, selector: string): Element | null {
  try {
    return page.document.querySelector(selector)
  } catch {
    return null
  }
}

/** Scrolls the element a selector finds into the middle of the page, when there is one. */
export function revealElement(page: Window, selector: string) {
  found(page, selector)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/** The boxes of the elements the selectors find, in the page's viewport; null for one it no longer finds. */
export function boxesOf(page: Window, selectors: readonly string[]): Record<string, SnipArea | null> {
  return Object.fromEntries(
    selectors.map((selector) => {
      const element = found(page, selector)
      if (!element) return [selector, null]
      const { x, y, width, height } = element.getBoundingClientRect()
      return [selector, { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }]
    }),
  )
}

/**
 * Follows where the elements the selectors find sit in the page's viewport: told once at the start, then at most once
 * a frame as the page scrolls, resizes or changes, and only when a box moved. Returns how to stop.
 */
export function trackBoxes(
  page: Window,
  selectors: readonly string[],
  onBoxes: (boxes: Record<string, SnipArea | null>) => void,
) {
  let last = ''
  let frame = 0
  const read = () => {
    frame = 0
    const boxes = boxesOf(page, selectors)
    const signature = JSON.stringify(boxes)
    if (signature === last) return
    last = signature
    onBoxes(boxes)
  }
  const soon = () => {
    if (!frame) frame = page.requestAnimationFrame(read)
  }
  read()
  page.addEventListener('scroll', soon, true)
  page.addEventListener('resize', soon)
  const changes = new MutationObserver(soon)
  changes.observe(page.document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'open'],
    characterData: true,
  })
  return () => {
    page.removeEventListener('scroll', soon, true)
    page.removeEventListener('resize', soon)
    changes.disconnect()
    if (frame) page.cancelAnimationFrame(frame)
  }
}
