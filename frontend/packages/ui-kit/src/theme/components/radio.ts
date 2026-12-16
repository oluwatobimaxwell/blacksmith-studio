import { radioAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(radioAnatomy.keys)

const baseStyle = definePartsStyle({
  control: {
    bg: 'surface.paper',
    borderWidth: '1.5px',
    borderColor: 'border',
    transition: 'all 0.15s ease',
    _checked: {
      bg: 'accent',
      borderColor: 'accent',
      color: 'white',
      _hover: {
        bg: 'accent.hover',
        borderColor: 'accent.hover',
      },
      _before: {
        w: '50%',
        h: '50%',
      },
    },
    _hover: { borderColor: 'slate.400' },
    _focusVisible: {
      boxShadow: 'focus',
    },
    _invalid: { borderColor: 'danger' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  label: {
    fontFamily: 'body',
    color: 'ink',
    letterSpacing: 'normal',
    _disabled: { opacity: 0.5 },
  },
})

const sizes = {
  sm: definePartsStyle({
    control: { boxSize: '14px' },
    label: { fontSize: '12px', ml: '8px' },
  }),
  md: definePartsStyle({
    control: { boxSize: '16px' },
    label: { fontSize: '13px', ml: '10px' },
  }),
  lg: definePartsStyle({
    control: { boxSize: '20px' },
    label: { fontSize: '14px', ml: '12px' },
  }),
}

export const Radio = defineMultiStyleConfig({
  baseStyle,
  sizes,
  defaultProps: { size: 'md' },
})
