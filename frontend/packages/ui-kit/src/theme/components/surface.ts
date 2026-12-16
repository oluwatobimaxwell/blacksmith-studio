import { defineStyleConfig } from '@chakra-ui/react'

/** The kit `Surface`: `variant` is its tone. */
export const Surface = defineStyleConfig({
  baseStyle: {
    border: '1px solid',
    overflow: 'hidden',
  },
  sizes: {
    xs: { borderRadius: 'sm', boxShadow: 'xs', p: 'sm' },
    sm: { borderRadius: 'sm', boxShadow: 'xs', p: 'md' },
    md: { borderRadius: 'md', boxShadow: 'sm', p: 'md' },
    lg: { borderRadius: 'lg', boxShadow: 'md', p: 'lg' },
    xl: { borderRadius: 'lg', boxShadow: 'lg', p: 'xl' },
  },
  variants: {
    paper: {
      bg: 'surface.paper',
      borderColor: 'blackAlpha.200',
      _dark: { borderColor: 'whiteAlpha.200' },
    },
    subtle: { bg: 'surface.subtle', borderColor: 'border.subtle' },
    accent: { bg: 'accent.soft', borderColor: 'accent.line' },
  },
  defaultProps: { variant: 'paper', size: 'md' },
})
