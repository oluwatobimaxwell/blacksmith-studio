import { menuAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(menuAnatomy.keys)

const baseStyle = definePartsStyle({
  list: {
    bg: 'surface.paper',
    borderRadius: 'lg',
    border: '1px solid',
    borderColor: 'blackAlpha.200',
    _dark: { borderColor: 'whiteAlpha.200' },
    boxShadow: 'lg',
    py: '6px',
    minW: '200px',
    // Safety rails, so no call site has to remember them. A menu sizes
    // itself to its longest line, which is fine for "Rename" and not
    // fine for a menu carrying a sentence — that one grew into a banner
    // running most of the way across the screen, and off the edge of a
    // phone entirely. The viewport cap is what makes any menu usable on
    // a narrow screen; the height cap and scroll are the same bargain
    // for a long list. Every one of these is overridable per menu.
    maxW: 'calc(100vw - 24px)',
    maxH: '60vh',
    overflowY: 'auto',
    // Replaces the `overflow: hidden` this used to carry — same
    // clipping, but leaving the vertical axis free to scroll.
    overflowX: 'hidden',
  },
  item: {
    fontFamily: 'body',
    fontSize: '13px',
    color: 'ink',
    px: '14px',
    py: '8px',
    bg: 'transparent',
    // Long labels wrap rather than running the list wider than the cap
    // above and clipping. A menu row is usually one short line, so this
    // costs nothing until a label is genuinely long.
    whiteSpace: 'normal',
    transition: 'background 0.1s ease',
    _hover: { bg: 'surface.subtle' },
    _focus: { bg: 'surface.subtle' },
    _active: { bg: 'surface.subtle' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  divider: {
    borderColor: 'border.subtle',
    my: '4px',
    mx: 0,
  },
  groupTitle: {
    fontFamily: 'mono',
    fontSize: '10px',
    fontWeight: 600,
    color: 'ink.muted',
    textTransform: 'uppercase',
    letterSpacing: 'wider',
    px: '14px',
    py: '6px',
    mb: 0,
  },
  command: {
    fontFamily: 'mono',
    fontSize: '10.5px',
    color: 'ink.muted',
    letterSpacing: 'wide',
  },
})

export const Menu = defineMultiStyleConfig({ baseStyle })
