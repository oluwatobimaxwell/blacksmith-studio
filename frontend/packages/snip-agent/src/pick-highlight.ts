/** The highlight's colour: the studio's green, the same on any page. */
const COLOUR = '#22c55e'

/** Above anything a page can stack. */
const TOP = '2147483647'

export interface PickHighlight {
  /** Over a box of the viewport, labelled with what it is. */
  show: (box: DOMRect, label: string) => void
  hide: () => void
  remove: () => void
}

/**
 * The outline over the element under the pointer while the reviewer picks one, with its tag and size beside it. It
 * lives in a shadow root of its own, so the page's styles cannot reach it, lets the pointer through, and the page's
 * cursor is a crosshair until it is taken away.
 */
export function createPickHighlight(doc: Document): PickHighlight {
  const host = doc.createElement('blacksmith-pick')
  host.style.cssText = `all: initial; position: fixed; inset: 0; pointer-events: none; z-index: ${TOP};`
  const root = host.attachShadow({ mode: 'closed' })
  const box = doc.createElement('div')
  box.style.cssText = `position: fixed; display: none; box-sizing: border-box; border: 2px solid ${COLOUR}; background: rgba(34, 197, 94, 0.1); border-radius: 2px; transition: all 60ms ease-out;`
  const label = doc.createElement('div')
  label.style.cssText = `position: fixed; display: none; padding: 2px 6px; border-radius: 4px; background: ${COLOUR}; color: #04130a; font: 500 11px/16px ui-monospace, SFMono-Regular, Menlo, monospace; white-space: nowrap;`
  root.append(box, label)
  const cursor = doc.createElement('style')
  cursor.textContent = '* { cursor: crosshair !important; }'
  doc.documentElement.append(host)
  doc.head?.append(cursor)

  return {
    show: (rect, text) => {
      Object.assign(box.style, {
        display: 'block',
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      })
      label.textContent = text
      const above = rect.top >= 22
      Object.assign(label.style, {
        display: 'block',
        left: `${Math.max(rect.left, 0)}px`,
        top: `${above ? rect.top - 20 : rect.bottom + 2}px`,
      })
    },
    hide: () => {
      box.style.display = 'none'
      label.style.display = 'none'
    },
    remove: () => {
      host.remove()
      cursor.remove()
    },
  }
}
