import type { BoxProps } from '@chakra-ui/react'

/** Where the lightbox's buttons sit over the picture: close in its corner, remove beside it, the steps outside its edges. */
export const CORNER: BoxProps = { top: '8px', right: '8px' }
/** Beside the close, to its left. */
export const BESIDE_CORNER: BoxProps = { top: '8px', right: '44px' }
export const BEFORE: BoxProps = { top: '50%', transform: 'translateY(-50%)', right: 'calc(100% + 12px)' }
export const AFTER: BoxProps = { top: '50%', transform: 'translateY(-50%)', left: 'calc(100% + 12px)' }
