import { selectAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(selectAnatomy.keys)

const baseStyle = definePartsStyle({
  field: {
    fontFamily: 'body',
    color: 'ink',
    _placeholder: { color: 'ink.faint' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  icon: { color: 'ink.muted' },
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

const outline = definePartsStyle({
  field: {
    bg: 'surface.paper',
    border: '1px solid',
    borderColor: 'border',
    _hover: { borderColor: 'slate.300' },
    _focusVisible: {
      borderColor: 'accent',
      boxShadow: 'focus',
    },
    _invalid: {
      borderColor: 'danger',
      boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.18)',
    },
  },
})

export const Select = defineMultiStyleConfig({
  baseStyle,
  sizes,
  variants: { outline },
  defaultProps: {
    variant: 'outline',
    size: 'md',
  },
})
