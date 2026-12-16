import { drawerAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(drawerAnatomy.keys)

const baseStyle = definePartsStyle({
  overlay: {
    bg: 'rgba(0, 0, 0, 0.5)',
    backdropFilter: 'blur(4px)',
  },
  dialog: {
    // The deepest surface *of the current mode*, which is what makes a
    // drawer read as pulled across the app rather than another sheet
    // of its paper. In dark mode this is `night.canvas` — the same
    // value `surface.deep` resolves to, so the dark panel is
    // unchanged. In light mode it stays light, which `surface.deep`
    // could not: that token is fixed dark in both modes, and in light
    // it is `slate.900` — the exact value of `ink`, so every drawer
    // rendered its text at 1:1 contrast against its own background.
    //
    // Set here rather than at each call site: three of them had
    // drifted between `paper` and `canvas` already.
    bg: 'surface.canvas',
    color: 'ink',
    boxShadow: 'lg',
  },
  header: {
    fontFamily: 'heading',
    fontSize: '17px',
    fontWeight: 600,
    color: 'ink',
    letterSpacing: 'snug',
    px: '24px',
    pt: '20px',
    pb: '12px',
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
  },
  closeButton: {
    color: 'ink.muted',
    borderRadius: 'sm',
    top: '14px',
    right: '14px',
    _hover: { bg: 'surface.subtle', color: 'ink' },
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
    },
  },
  body: {
    px: '24px',
    py: '16px',
    color: 'ink.subtle',
    fontFamily: 'body',
    fontSize: '14px',
    lineHeight: 'normal',
  },
  footer: {
    px: '24px',
    py: '14px',
    borderTop: '1px solid',
    borderColor: 'border.subtle',
    bg: 'surface.canvas',
    gap: 2,
  },
})

export const Drawer = defineMultiStyleConfig({ baseStyle })
