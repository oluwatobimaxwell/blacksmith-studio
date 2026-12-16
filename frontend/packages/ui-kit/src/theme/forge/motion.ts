import type { Variants } from 'framer-motion'

const EASE = [0.2, 0.7, 0.2, 1]

/**
 * The forge entrance for menus and popovers: a 180ms fade with a 6px
 * rise. Under reduced motion it only fades, and instantly.
 */
export function forgeEntrance(isReduced: boolean): Variants {
  return {
    enter: {
      visibility: 'visible',
      opacity: 1,
      y: 0,
      transition: { duration: isReduced ? 0 : 0.18, ease: EASE },
    },
    exit: {
      opacity: 0,
      y: isReduced ? 0 : 6,
      transition: { duration: isReduced ? 0 : 0.12, ease: EASE },
      transitionEnd: { visibility: 'hidden' },
    },
  }
}
