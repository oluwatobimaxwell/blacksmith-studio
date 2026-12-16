import { defineStyleConfig } from '@chakra-ui/react'

export const Container = defineStyleConfig({
  baseStyle: {
    px: { base: '24px', md: '40px' },
  },
  sizes: {
    narrow: { maxW: '720px' },
    default: { maxW: '1100px' },
    wide: { maxW: '1400px' },
    full: { maxW: '100%' },
  },
  defaultProps: { size: 'default' },
})
