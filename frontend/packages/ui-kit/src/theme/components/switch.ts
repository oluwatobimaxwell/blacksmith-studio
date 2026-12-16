import { switchAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(switchAnatomy.keys)

const baseStyle = definePartsStyle({
  track: {
    bg: 'slate.300',
    transition: 'background 0.15s ease',
    _dark: { bg: 'slate.700' },
    _checked: {
      bg: 'accent',
    },
    _focusVisible: {
      boxShadow: 'focus',
    },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  thumb: {
    bg: 'white',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.18), 0 1px 2px rgba(0, 0, 0, 0.12)',
  },
})

export const Switch = defineMultiStyleConfig({
  baseStyle,
  defaultProps: { size: 'md' },
})
