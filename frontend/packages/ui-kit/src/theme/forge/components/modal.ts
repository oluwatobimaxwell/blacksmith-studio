import { modalAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Modal as classic } from '../../components/modal'
import { focusOutline } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(modalAnatomy.keys)

const classicParts = classic.baseStyle as Record<string, Record<string, unknown>>

export const Modal = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    ...classicParts,
    dialog: {
      ...classicParts.dialog,
      borderRadius: 'xl',
      border: 'none',
      boxShadow: 'float',
    },
    header: {
      ...classicParts.header,
      fontWeight: 500,
      letterSpacing: '-0.02em',
    },
    closeButton: {
      ...classicParts.closeButton,
      borderRadius: 'pill',
      _focusVisible: focusOutline,
    },
  }),
  sizes: classic.sizes,
})
