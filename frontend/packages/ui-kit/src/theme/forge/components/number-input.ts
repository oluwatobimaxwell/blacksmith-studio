import { numberInputAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { fieldBase, fieldOutline, fieldSizes } from './field'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(numberInputAnatomy.keys)

// The field look sits in `outline` rather than `baseStyle`: Chakra's own
// `outline` variant is the default and would otherwise paint over it.
export const NumberInput = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    field: fieldBase,
    stepperGroup: { borderLeft: '1px solid', borderColor: 'border.subtle' },
    stepper: {
      color: 'ink.muted',
      borderColor: 'border.subtle',
      _hover: { color: 'ink', bg: 'surface.subtle' },
      _active: { bg: 'surface.subtle' },
    },
  }),
  sizes: {
    sm: definePartsStyle({ field: fieldSizes.sm }),
    md: definePartsStyle({ field: fieldSizes.md }),
    lg: definePartsStyle({ field: fieldSizes.lg }),
  },
  variants: { outline: definePartsStyle({ field: fieldOutline }) },
  defaultProps: { variant: 'outline', size: 'md' },
})
