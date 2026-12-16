import { popoverAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(popoverAnatomy.keys)

/** Paper, 18px corners and the float shadow, like a menu. */
export const Popover = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    content: {
      '--popper-bg': 'var(--chakra-colors-surface-paper)',
      '--popper-arrow-bg': 'var(--chakra-colors-surface-paper)',
      '--popper-arrow-shadow-color': 'var(--chakra-colors-border-subtle)',
      _dark: {
        '--popper-bg': 'var(--chakra-colors-surface-paper)',
        '--popper-arrow-shadow-color': 'var(--chakra-colors-border-subtle)',
      },
      color: 'ink',
      border: 'none',
      borderRadius: '18px',
      boxShadow: 'float',
      _focusVisible: { outline: 'none', boxShadow: 'float' },
    },
    header: { borderColor: 'border.subtle' },
    footer: { borderColor: 'border.subtle' },
  }),
})
