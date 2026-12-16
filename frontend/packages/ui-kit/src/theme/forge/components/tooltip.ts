import { defineStyleConfig } from '@chakra-ui/react'
import { Tooltip as classic } from '../../components/tooltip'

export const Tooltip = defineStyleConfig({
  baseStyle: {
    ...(classic.baseStyle as Record<string, unknown>),
    borderRadius: 'md',
    boxShadow: 'float',
  },
})
