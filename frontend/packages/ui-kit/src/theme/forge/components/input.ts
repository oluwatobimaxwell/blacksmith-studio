import { inputAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { fieldBase, fieldOutline, fieldSizes } from './field'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(inputAnatomy.keys)

const sizes = {
  sm: definePartsStyle({ field: fieldSizes.sm, element: { h: fieldSizes.sm.h, w: fieldSizes.sm.h } }),
  md: definePartsStyle({ field: fieldSizes.md, element: { h: fieldSizes.md.h, w: fieldSizes.md.h } }),
  lg: definePartsStyle({ field: fieldSizes.lg, element: { h: fieldSizes.lg.h, w: fieldSizes.lg.h } }),
}

export const Input = defineMultiStyleConfig({
  baseStyle: definePartsStyle({ field: fieldBase }),
  sizes,
  variants: { outline: definePartsStyle({ field: fieldOutline }) },
  defaultProps: { variant: 'outline', size: 'md' },
})
