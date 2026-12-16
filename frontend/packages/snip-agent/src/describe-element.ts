import { elementComponent } from './element-component'
import { elementSelector } from './element-selector'
import type { PickedElement } from './protocol'

/** How much of an element's text a note keeps. */
const TEXT_LIMIT = 120

/** What a note keeps of a picked element: where it is, what it says, its size on screen, and its component. */
export function describeElement(element: Element): PickedElement {
  const box = element.getBoundingClientRect()
  const text = ((element as HTMLElement).innerText ?? element.textContent ?? '').replace(/\s+/g, ' ').trim()
  return {
    selector: elementSelector(element),
    text: text.length > TEXT_LIMIT ? `${text.slice(0, TEXT_LIMIT - 1)}…` : text,
    width: Math.round(box.width),
    height: Math.round(box.height),
    component: elementComponent(element),
  }
}
