import { defineStyleConfig } from '@chakra-ui/react'

export const Textarea = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    color: 'ink',
    _placeholder: { color: 'ink.faint' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  sizes: {
    sm: { fontSize: '13px', px: '12px', py: '10px', borderRadius: 'sm' },
    md: { fontSize: '14px', px: '14px', py: '12px', borderRadius: 'sm' },
    lg: { fontSize: '15px', px: '16px', py: '14px', borderRadius: 'md' },
  },
  variants: {
    outline: {
      bg: 'surface.paper',
      border: '1px solid',
      borderColor: 'border',
      _hover: { borderColor: 'slate.300' },
      _focusVisible: {
        borderColor: 'accent',
        boxShadow: 'focus',
      },
      _invalid: {
        borderColor: 'danger',
        boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.18)',
      },
    },
  },
  defaultProps: {
    variant: 'outline',
    size: 'md',
  },
})
