import { selectAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { fieldBase, fieldOutline, fieldSizes } from './field'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(selectAnatomy.keys)

export const Select = defineMultiStyleConfig({
  baseStyle: definePartsStyle({ field: fieldBase, icon: { color: 'ink.muted' } }),
  sizes: {
    sm: definePartsStyle({ field: fieldSizes.sm }),
    md: definePartsStyle({ field: fieldSizes.md }),
    lg: definePartsStyle({ field: fieldSizes.lg }),
  },
  variants: { outline: definePartsStyle({ field: fieldOutline }) },
  defaultProps: { variant: 'outline', size: 'md' },
})
