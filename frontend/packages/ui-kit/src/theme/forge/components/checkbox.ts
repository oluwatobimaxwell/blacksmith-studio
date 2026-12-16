import { checkboxAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { focusOutline, stateTransition } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(checkboxAnatomy.keys)

const checked = {
  bg: 'brand',
  borderColor: 'brand',
  color: 'brand.contrast',
  _hover: { bg: 'brand.hover', borderColor: 'brand.hover' },
}

export const Checkbox = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    control: {
      ...stateTransition,
      bg: 'surface.paper',
      borderWidth: '1.5px',
      borderColor: 'border',
      borderRadius: 'xs',
      _hover: { borderColor: 'ink.faint' },
      _checked: checked,
      _indeterminate: checked,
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
    icon: { color: 'brand.contrast' },
  }),
  sizes: {
    sm: definePartsStyle({ control: { boxSize: '14px' }, label: { fontSize: '12px', ml: '8px' } }),
    md: definePartsStyle({ control: { boxSize: '16px' }, label: { fontSize: '13px', ml: '10px' } }),
    lg: definePartsStyle({ control: { boxSize: '20px' }, label: { fontSize: '14px', ml: '12px' } }),
  },
  defaultProps: { size: 'md' },
})
