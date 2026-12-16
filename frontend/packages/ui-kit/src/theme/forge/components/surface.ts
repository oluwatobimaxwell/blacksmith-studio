import { defineStyleConfig } from '@chakra-ui/react'

/**
 * A hairline shadow in place of a border, and no drop shadow. The
 * border stays, transparent, so a caller's own `borderColor` still
 * draws one and nothing moves by a pixel.
 */
export const Surface = defineStyleConfig({
  baseStyle: {
    border: '1px solid',
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  sizes: {
    xs: { borderRadius: 'md', p: 'sm' },
    sm: { borderRadius: 'lg', p: 'md' },
    md: { borderRadius: 'xl', p: 'md' },
    lg: { borderRadius: 'xl', p: 'lg' },
    xl: { borderRadius: 'xl', p: 'xl' },
  },
  variants: {
    paper: { bg: 'surface.paper', boxShadow: 'card' },
    subtle: { bg: 'surface.subtle', boxShadow: 'hairline' },
    accent: {
      bg: 'brand.tint',
      boxShadow: '0 0 0 1px var(--chakra-colors-brand-line)',
    },
  },
  defaultProps: { variant: 'paper', size: 'md' },
})
