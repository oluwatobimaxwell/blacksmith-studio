import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { useShownColorMode } from './use-shown-color-mode'

/** How far below the screen something may be and still be about to be seen. */
const NEAR = '400px'

/** The mode the page is shown in, once what `ref` is on is on the screen or nearly: null until then, so something heavy
 *  further down the page is not fetched before it is wanted. */
export function useModeOnceNear<T extends Element>() {
  const ref = useRef<T>(null)
  const isNear = useInView(ref, { once: true, margin: NEAR })
  const mode = useShownColorMode()
  return { ref, mode: isNear ? mode : null }
}
