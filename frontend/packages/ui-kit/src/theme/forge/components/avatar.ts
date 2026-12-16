import { avatarAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(avatarAnatomy.keys)

export const Avatar = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    container: {
      bg: 'brand.soft',
      color: 'brand.text',
      fontFamily: 'heading',
      fontWeight: 500,
      letterSpacing: '-0.01em',
    },
    label: { fontFamily: 'heading', fontWeight: 500 },
  }),
})
