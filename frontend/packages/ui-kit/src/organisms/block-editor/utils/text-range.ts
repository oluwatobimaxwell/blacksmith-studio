import { SUGGESTED_INSERTION_CLASS } from './suggestion-marks'

/** The first place `text` is written inside `element`, across its text nodes (words a suggestion only shows left out), as a DOM range; none if it is not. Given
 *  `inside`, only where it falls within the first place that passage is written. */
export function textRangeIn(element: HTMLElement, text: string, inside?: string): Range | null {
  if (!text) return null
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest(`.${SUGGESTED_INSERTION_CLASS}`)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  })
  const nodes: Text[] = []
  let whole = ''
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    nodes.push(node as Text)
    whole += node.textContent ?? ''
  }
  const within = inside === undefined ? 0 : whole.indexOf(inside)
  if (within < 0) return null
  const start = whole.indexOf(text, within)
  if (start < 0 || (inside !== undefined && start + text.length > within + inside.length)) return null
  const range = document.createRange()
  const end = start + text.length
  let passed = 0
  for (const node of nodes) {
    const length = node.textContent?.length ?? 0
    if (start >= passed && start <= passed + length) range.setStart(node, start - passed)
    if (end >= passed && end <= passed + length) {
      range.setEnd(node, end - passed)
      break
    }
    passed += length
  }
  return range
}
