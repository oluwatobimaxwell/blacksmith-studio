import { defineStyleConfig } from '@chakra-ui/react'
import { Button as forge } from '../../forge/components/button'

/** Forge's buttons with small corners; `sm`, the size a page's head and rows use, is 28px, and `secondary` is a quiet
 *  fill rather than an outline. */
export const Button = defineStyleConfig({
  ...forge,
  baseStyle: { ...forge.baseStyle, borderRadius: 'sm' },
  sizes: {
    ...forge.sizes,
    xs: { h: '24px', fontSize: '12px', px: '8px', gap: 1 },
    sm: { h: '28px', fontSize: '14px', px: '10px', gap: 1.5 },
  },
  variants: {
    ...forge.variants,
    secondary: {
      bg: 'border.subtle',
      color: 'ink',
      _hover: { bg: 'border', _disabled: { bg: 'border.subtle' } },
    },
  },
})
