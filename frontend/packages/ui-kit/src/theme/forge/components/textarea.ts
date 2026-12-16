import { defineStyleConfig } from '@chakra-ui/react'
import { fieldBase, fieldOutline } from './field'

export const Textarea = defineStyleConfig({
  baseStyle: fieldBase,
  sizes: {
    sm: { fontSize: '13px', px: '12px', py: '10px' },
    md: { fontSize: '14px', px: '14px', py: '12px' },
    lg: { fontSize: '15px', px: '16px', py: '14px' },
  },
  variants: { outline: fieldOutline },
  defaultProps: { variant: 'outline', size: 'md' },
})
