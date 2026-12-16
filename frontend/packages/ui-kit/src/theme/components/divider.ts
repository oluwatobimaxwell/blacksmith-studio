import { defineStyleConfig } from '@chakra-ui/react'

export const Divider = defineStyleConfig({
  baseStyle: {
    borderColor: 'border',
    opacity: 1,
    borderStyle: 'solid',
  },
  variants: {
    solid: { borderColor: 'border' },
    subtle: { borderColor: 'border.subtle' },
  },
  defaultProps: {
    variant: 'solid',
  },
})
