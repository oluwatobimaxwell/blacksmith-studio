import { modalAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(modalAnatomy.keys)

const baseStyle = definePartsStyle({
  // Darker and softer than the page behind it. At 50% and 4px the
  // page stayed legible through the overlay, so a dialog read as a
  // card lying on a document you were still reading rather than as
  // the only thing on screen.
  overlay: {
    bg: 'rgba(0, 0, 0, 0.62)',
    backdropFilter: 'blur(10px) saturate(120%)',
  },
  dialog: {
    bg: 'surface.paper',
    color: 'ink',
    borderRadius: 'xl',
    border: '1px solid',
    borderColor: 'border.subtle',
    overflow: 'hidden',
    // Two shadows and a lit top edge. A dark card on a dark canvas
    // has almost no border contrast to work with, so depth has to
    // come from the shadow: a wide, soft cast for the distance off
    // the page and a tighter one under the card for its own weight.
    // The inset hairline catches the top edge the way a real surface
    // would, which is what separates it from a flat rectangle. In
    // light mode a white line on a white card is simply invisible,
    // and costs nothing.
    boxShadow:
      '0 32px 64px -16px rgba(0, 0, 0, 0.55),' +
      ' 0 8px 24px -8px rgba(0, 0, 0, 0.35),' +
      ' inset 0 1px 0 rgba(255, 255, 255, 0.06)',
  },
  header: {
    fontFamily: 'heading',
    fontSize: '18px',
    fontWeight: 600,
    color: 'ink',
    letterSpacing: 'snug',
    px: '28px',
    pt: '26px',
    pb: '10px',
    // Room for the close button to sit clear of a long title rather
    // than on top of it.
    pr: '56px',
  },
  closeButton: {
    color: 'ink.faint',
    borderRadius: 'md',
    top: '18px',
    right: '18px',
    _hover: { bg: 'surface.subtle', color: 'ink' },
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
    },
  },
  body: {
    px: '28px',
    py: '14px',
    color: 'ink.subtle',
    fontFamily: 'body',
    fontSize: '14px',
    lineHeight: 'normal',
  },
  footer: {
    px: '28px',
    py: '18px',
    borderTop: '1px solid',
    borderColor: 'border.subtle',
    bg: 'surface.canvas',
    gap: 2,
  },
})

/**
 * Only `full`, because it is the only stock size this theme breaks.
 *
 * `extendTheme` deep-merges into Chakra's defaults, so every other
 * size — `xs` through `6xl` — arrives intact and works untouched. What
 * does not survive is `full`: Chakra's version sets `maxW`, `minH` and
 * `borderRadius`, and says nothing about `border` or `boxShadow`. Those
 * come from `baseStyle.dialog` above, so a full-screen dialog kept a
 * 1px border and a card shadow around the entire viewport.
 *
 * So this clears them, and takes `w` and the dvh-aware `screen` height
 * while it is here — a full-screen dialog is a different kind of
 * surface from a dialog: it is the whole screen, not a card on top of
 * one.
 *
 * **Bounded to the viewport, not merely filling it.** `minH` alone
 * meant tall content grew the dialog past the screen, and Chakra's
 * container — which is `overflow: auto` — then scrolled the whole
 * thing: header, body and all. For a form that reads as an oddly tall
 * page; for a conversation it is broken, because the composer is
 * supposed to stay pinned at the bottom and instead sat below the fold.
 * Fixing the height here means whatever is inside decides what
 * scrolls, which for a conversation is the message list alone.
 */
const sizes = {
  full: definePartsStyle({
    // The container is what scrolls when the dialog outgrows the
    // screen. Nothing should: the dialog is exactly the viewport.
    dialogContainer: {
      overflow: 'hidden',
    },
    dialog: {
      w: '100vw',
      maxW: '100vw',
      // `screen` is `100dvh` where the browser has it; Chakra's stock
      // `full` uses `$100vh`, which crops the bottom of the dialog
      // under mobile browser chrome.
      h: 'screen',
      maxH: 'screen',
      my: 0,
      borderRadius: 'none',
      border: 'none',
      boxShadow: 'none',
    },
  }),
}

export const Modal = defineMultiStyleConfig({ baseStyle, sizes })
