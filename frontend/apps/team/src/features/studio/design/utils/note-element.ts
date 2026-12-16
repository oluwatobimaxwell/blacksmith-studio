import type { PickedElement } from '@blacksmith/snip-agent/protocol'

/** The element a note was picked from, as the server keeps it; null for a note that was not picked. */
export function noteElementOf(note: { element?: unknown }): PickedElement | null {
  const element = note.element as Partial<PickedElement> | null | undefined
  if (!element || typeof element.selector !== 'string' || !element.selector) return null
  return {
    selector: element.selector,
    text: element.text ?? '',
    width: element.width ?? 0,
    height: element.height ?? 0,
    component: element.component ?? '',
  }
}

/** The element in a few words: the component that drew it when known, else the last step of its selector. */
export function noteElementLabel(element: PickedElement): string {
  if (element.component) return `<${element.component}>`
  const steps = element.selector.split('>')
  return steps[steps.length - 1]?.trim() || element.selector
}

/** Everything known of the element, for a tooltip: where it is, what it says, and its size. */
export function noteElementDetail(element: PickedElement): string {
  return [element.selector, element.text && `“${element.text}”`, `${element.width}×${element.height} px`]
    .filter(Boolean)
    .join(' · ')
}
