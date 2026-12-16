import { defineStyleConfig } from '@chakra-ui/react'

export const Link = defineStyleConfig({
  baseStyle: {
    color: 'accent',
    fontWeight: 500,
    textDecoration: 'none',
    transition: 'color 0.15s ease',
    _hover: {
      color: 'accent.hover',
      textDecoration: 'underline',
      textUnderlineOffset: '2px',
    },
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
      borderRadius: '2px',
    },
  },
})
