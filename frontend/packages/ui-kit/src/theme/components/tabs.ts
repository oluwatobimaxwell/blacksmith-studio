import { tabsAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(tabsAnatomy.keys)

const baseStyle = definePartsStyle({
  root: {},
  tab: {
    fontFamily: 'body',
    fontSize: '13px',
    fontWeight: 500,
    color: 'ink.muted',
    letterSpacing: 'normal',
    px: '14px',
    py: '10px',
    transition: 'all 0.15s ease',
    _hover: { color: 'ink.subtle' },
    _selected: {
      color: 'ink',
      fontWeight: 500,
    },
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
      borderRadius: 'sm',
    },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  tabpanel: {
    px: 0,
    py: '20px',
  },
})

const line = definePartsStyle({
  tablist: {
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
    gap: '4px',
  },
  tab: {
    borderBottom: '2px solid',
    borderColor: 'transparent',
    marginBottom: '-1px',
    _selected: {
      color: 'ink',
      fontWeight: 500,
      borderColor: 'accent',
    },
  },
})

const pill = definePartsStyle({
  tablist: {
    gap: '2px',
    p: '2px',
    bg: 'surface.subtle',
    borderRadius: 'md',
    display: 'inline-flex',
  },
  tab: {
    px: '12px',
    py: '6px',
    fontSize: '12px',
    borderRadius: 'sm',
    _selected: {
      color: 'ink',
      fontWeight: 500,
      bg: 'surface.paper',
      boxShadow: 'xs',
    },
  },
})

export const Tabs = defineMultiStyleConfig({
  baseStyle,
  variants: { line, pill },
  defaultProps: {
    variant: 'line',
    colorScheme: undefined,
  },
})
