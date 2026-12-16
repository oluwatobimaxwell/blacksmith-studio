import { radioAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { focusOutline, stateTransition } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(radioAnatomy.keys)

export const Radio = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    control: {
      ...stateTransition,
      bg: 'surface.paper',
      borderWidth: '1.5px',
      borderColor: 'border',
      _hover: { borderColor: 'ink.faint' },
      _checked: {
        bg: 'brand',
        borderColor: 'brand',
        // The dot is `currentColor`.
        color: 'brand.contrast',
        _hover: { bg: 'brand.hover', borderColor: 'brand.hover' },
        _before: { w: '50%', h: '50%' },
      },
      _focusVisible: focusOutline,
      _invalid: { borderColor: 'danger' },
      _disabled: { opacity: 0.5, cursor: 'not-allowed' },
    },
    label: {
      fontFamily: 'body',
      color: 'ink',
      letterSpacing: 'normal',
      _disabled: { opacity: 0.5 },
    },
  }),
  sizes: {
    sm: definePartsStyle({ control: { boxSize: '14px' }, label: { fontSize: '12px', ml: '8px' } }),
    md: definePartsStyle({ control: { boxSize: '16px' }, label: { fontSize: '13px', ml: '10px' } }),
    lg: definePartsStyle({ control: { boxSize: '20px' }, label: { fontSize: '14px', ml: '12px' } }),
  },
  defaultProps: { size: 'md' },
})
