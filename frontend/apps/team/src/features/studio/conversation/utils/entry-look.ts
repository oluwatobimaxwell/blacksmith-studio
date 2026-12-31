import type { FlexProps } from '@chakra-ui/react'

/**
 * How each entry of the chat is laid out: skipped by the browser while it is off screen, so a long chat lays out and
 * paints only what is in view, yet stays on the page for find and screen readers. Until it is first drawn it counts
 * as about as tall as a short entry; after that, as tall as it was.
 *
 * What is skipped is clipped to the entry's box, so the box reaches a little past what it holds on every side, given
 * back by the margins: a card's shadow and a focus ring are not cut off, and nothing moves.
 */
export const ENTRY_LOOK: FlexProps = {
  direction: 'column',
  gap: 'lg',
  mx: '-sm',
  my: '-sm',
  px: 'sm',
  py: 'sm',
  sx: { contentVisibility: 'auto', containIntrinsicSize: 'auto 120px' },
}
