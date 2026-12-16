import { breadcrumbAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(breadcrumbAnatomy.keys)

const baseStyle = definePartsStyle({
  link: {
    fontFamily: 'mono',
    fontSize: '11.5px',
    color: 'ink.muted',
    textDecoration: 'none',
    transition: 'color 0.15s ease',
    letterSpacing: '0.02em',
    _hover: {
      color: 'accent',
      textDecoration: 'none',
    },
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
      borderRadius: 'xs',
    },
    '&[aria-current="page"]': {
      color: 'ink.subtle',
      fontWeight: 600,
      cursor: 'default',
      _hover: {
        color: 'ink.subtle',
      },
    },
  },
  separator: {
    color: 'ink.faint',
    mx: '8px',
  },
})

export const Breadcrumb = defineMultiStyleConfig({ baseStyle })
