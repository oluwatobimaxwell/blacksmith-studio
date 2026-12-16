import { useBreakpointValue } from '@chakra-ui/react'

/** Chakra's defaults — this app declares no `breakpoints` override, so
 *  `md` is 768px and `lg` is 992px. Named here because the two callers
 *  that matter pick different ones for reasons worth writing down. */
export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl'

/**
 * Is the viewport narrower than `breakpoint` right now?
 *
 * Live rather than sampled once: it follows a resize or a rotation, so
 * a surface that keys a default off it does not stay wrong until the
 * next mount.
 *
 * `ssr: false` matters. Without it the first render answers from the
 * SSR fallback rather than from `matchMedia`, so a caller that latched
 * this into `useState` would get "narrow" on a desktop and keep it.
 * Callers should still prefer deriving over latching — see
 * `useConceptPanel` for the shape.
 */
export function useBelowBreakpoint(breakpoint: Breakpoint): boolean {
  const isBelow = useBreakpointValue<boolean>({ base: true, [breakpoint]: false }, { ssr: false, fallback: 'base' })
  // `undefined` only before the media query has resolved. Assume narrow
  // there: opening a panel that then has to be dismissed is a worse
  // first frame than one the reader opens themselves.
  return isBelow ?? true
}
