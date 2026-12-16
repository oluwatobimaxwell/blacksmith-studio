import { cardAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Card as classic } from '../../components/card'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(cardAnatomy.keys)

const classicParts = classic.baseStyle as Record<string, Record<string, unknown>>

const hairlineOnly = definePartsStyle({
  container: { boxShadow: 'card', border: 'none' },
})

/** A hairline in place of a border, no drop shadow, 16px corners. */
export const Card = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    ...classicParts,
    container: {
      bg: 'surface.paper',
      color: 'ink',
      overflow: 'hidden',
    },
  }),
  sizes: {
    sm: definePartsStyle({
      ...(classic.sizes?.sm as object),
      container: { borderRadius: 'lg' },
    }),
    md: definePartsStyle({ container: { borderRadius: 'xl' } }),
  },
  variants: {
    outline: hairlineOnly,
    elevated: hairlineOnly,
    flat: hairlineOnly,
  },
  defaultProps: { variant: 'outline', size: 'md' },
})
