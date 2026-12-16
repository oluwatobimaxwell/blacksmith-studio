import { switchAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { focusOutline, stateTransition } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(switchAnatomy.keys)

export const Switch = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    track: {
      ...stateTransition,
      bg: 'ink.faint',
      _checked: { bg: 'brand' },
      _focusVisible: focusOutline,
      _disabled: { opacity: 0.5, cursor: 'not-allowed' },
    },
    thumb: {
      bg: 'surface.paper',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
      _checked: { bg: 'brand.contrast' },
    },
  }),
  defaultProps: { size: 'md' },
})
