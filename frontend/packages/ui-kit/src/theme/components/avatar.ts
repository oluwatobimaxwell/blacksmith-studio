import { avatarAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(avatarAnatomy.keys)

const baseStyle = definePartsStyle({
  container: {
    background: 'linear-gradient(135deg, #ffffff, #d1d5db)',
    color: 'slate.900',
    fontFamily: 'heading',
    fontWeight: 600,
    letterSpacing: '-0.01em',
    boxShadow: '0 0 0 1px rgba(17, 24, 39, 0.04)',
  },
  label: {
    fontFamily: 'heading',
    fontWeight: 600,
  },
})

export const Avatar = defineMultiStyleConfig({ baseStyle })
