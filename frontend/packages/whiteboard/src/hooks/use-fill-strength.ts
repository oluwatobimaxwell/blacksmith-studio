import { useEffect, useRef, useState } from 'react'
import { colourOf } from '../elements/shared/board-colours'
import type { BoardElement } from '../model/board-element'
import type { ElementActions } from '../store/element-actions'

/** Where the alpha strip sits for a fill left at the soft tint. */
const SOFT_TINT = 20

type Filled = BoardElement & { color?: string; tint?: number }

/** How strong the selected elements' fill is: the strip from the page to the whole colour, shown as it is dragged and
 *  kept once let go, as one step, or put back to the soft tint. */
export function useFillStrength(elements: readonly BoardElement[], actions: ElementActions) {
  const first = elements[0] as Filled | undefined
  const shared = elements.every((element) => (element as Filled).tint === first?.tint) ? first?.tint : undefined
  const [shown, setShown] = useState(shared ?? SOFT_TINT)
  const latest = useRef(shown)
  useEffect(() => {
    latest.current = shared ?? SOFT_TINT
    setShown(latest.current)
  }, [shared])
  return {
    shown,
    isSoft: shared === undefined,
    from: colourOf(first?.color, 0).fill,
    to: colourOf(first?.color, 100).fill,
    knob: colourOf(first?.color, shown).fill,
    pick: (x: number) => {
      latest.current = Math.round(x * 100)
      setShown(latest.current)
    },
    keep: () => actions.update((element) => ({ ...element, tint: latest.current })),
    soften: () => actions.update((element) => ({ ...element, tint: undefined })),
  }
}
