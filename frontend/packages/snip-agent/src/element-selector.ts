/** How many ancestors a selector climbs before it settles for being exact enough. */
const MAX_DEPTH = 5

const QUOTED = /["\\\n]/g

/** A name that needs no escaping in a selector. */
const PLAIN_NAME = /^[A-Za-z][\w-]*$/

/**
 * A CSS selector a developer can search the code for and that finds the element on the page: its test id or id when
 * either is unique, else its tag and first classes, climbing its ancestors until the selector is unique or one of them
 * is named, with its place among same-tag siblings wherever that is needed to tell it apart.
 */
export function elementSelector(element: Element): string {
  const doc = element.ownerDocument
  const parts: string[] = []
  let current: Element | null = element
  for (let depth = 0; current && depth < MAX_DEPTH && current !== doc.documentElement; depth++) {
    const anchor = anchorOf(current)
    if (anchor) {
      parts.unshift(anchor)
      break
    }
    parts.unshift(stepOf(current))
    if (unique(doc, parts.join(' > '))) break
    current = current.parentElement
  }
  return parts.join(' > ')
}

/** The element's own name, when it is unique on the page. */
function anchorOf(element: Element): string | null {
  const doc = element.ownerDocument
  const testId = element.getAttribute('data-testid')
  if (testId) {
    const selector = `[data-testid="${testId.replace(QUOTED, '\\$&')}"]`
    if (unique(doc, selector)) return selector
  }
  if (element.id) {
    const selector = PLAIN_NAME.test(element.id) ? `#${element.id}` : `[id="${element.id.replace(QUOTED, '\\$&')}"]`
    if (unique(doc, selector)) return selector
  }
  return null
}

/** The element among its siblings: tag, two classes, and its place when a sibling would match as well. */
function stepOf(element: Element): string {
  const tag = element.tagName.toLowerCase()
  const classes = [...element.classList].filter((name) => PLAIN_NAME.test(name)).slice(0, 2)
  const step = tag + classes.map((name) => `.${name}`).join('')
  const parent = element.parentElement
  if (!parent) return step
  const alike = [...parent.children].filter((sibling) => sibling.tagName === element.tagName)
  return alike.length > 1 ? `${step}:nth-of-type(${alike.indexOf(element) + 1})` : step
}

function unique(doc: Document, selector: string): boolean {
  try {
    return doc.querySelectorAll(selector).length === 1
  } catch {
    return false
  }
}
