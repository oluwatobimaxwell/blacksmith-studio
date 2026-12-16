import { cardAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(cardAnatomy.keys)

const baseStyle = definePartsStyle({
  container: {
    bg: 'surface.paper',
    overflow: 'hidden',
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '2px',
    },
    _dark: {
      border: '1px solid',
      borderColor: 'whiteAlpha.200',
    },
  },
  header: {
    px: '22px',
    pt: '18px',
    pb: '14px',
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
  },
  body: {
    px: '22px',
    py: '18px',
  },
  footer: {
    px: '22px',
    py: '14px',
    bg: 'surface.canvas',
    borderTop: '1px solid',
    borderColor: 'border.subtle',
  },
})

const sizes = {
  sm: definePartsStyle({
    container: { borderRadius: 'md' },
    header: { px: '14px', pt: '12px', pb: '10px' },
    body: { px: '14px', py: '12px' },
    footer: { px: '14px', py: '10px' },
  }),
  md: definePartsStyle({
    container: { borderRadius: 'lg' },
  }),
}

const variants = {
  outline: definePartsStyle({
    container: {
      boxShadow:
        '0 0 0 1px rgba(17, 24, 39, 0.04), 0 1px 3px rgba(17, 24, 39, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
      _dark: {
        boxShadow: 'sm',
      },
    },
  }),
  elevated: definePartsStyle({
    container: {
      boxShadow:
        '0 0 0 1px rgba(17, 24, 39, 0.04), 0 4px 12px rgba(17, 24, 39, 0.05), 0 1px 3px rgba(17, 24, 39, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
      _dark: {
        boxShadow: 'md',
      },
    },
  }),
  flat: definePartsStyle({
    container: {
      boxShadow: 'none',
      border: '1px solid',
      borderColor: 'blackAlpha.100',
      _dark: {
        borderColor: 'whiteAlpha.100',
        border: '1px solid',
      },
    },
  }),
}

export const Card = defineMultiStyleConfig({
  baseStyle,
  sizes,
  variants,
  defaultProps: {
    variant: 'outline',
    size: 'md',
  },
})
