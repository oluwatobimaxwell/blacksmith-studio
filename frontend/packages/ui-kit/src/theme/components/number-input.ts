import { numberInputAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(numberInputAnatomy.keys)

const baseStyle = definePartsStyle({
  field: {
    fontFamily: 'body',
    color: 'ink',
    bg: 'surface.paper',
    border: '1px solid',
    borderColor: 'border',
    _placeholder: { color: 'ink.faint' },
    _hover: { borderColor: 'slate.300' },
    _focusVisible: {
      borderColor: 'accent',
      boxShadow: 'focus',
    },
    _invalid: {
      borderColor: 'danger',
      boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.18)',
    },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  stepperGroup: {
    borderLeft: '1px solid',
    borderColor: 'border.subtle',
  },
  stepper: {
    color: 'ink.muted',
    borderColor: 'border.subtle',
    _hover: { color: 'ink', bg: 'surface.subtle' },
    _active: { bg: 'surface.subtle' },
  },
})

const sizes = {
  sm: definePartsStyle({
    field: { h: '36px', fontSize: '13px', px: '12px', borderRadius: 'sm' },
  }),
  md: definePartsStyle({
    field: { h: '40px', fontSize: '14px', px: '14px', borderRadius: 'sm' },
  }),
  lg: definePartsStyle({
    field: { h: '48px', fontSize: '15px', px: '16px', borderRadius: 'md' },
  }),
}

export const NumberInput = defineMultiStyleConfig({
  baseStyle,
  sizes,
  defaultProps: { size: 'md' },
})
