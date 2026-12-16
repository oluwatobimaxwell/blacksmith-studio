import { defineStyleConfig } from '@chakra-ui/react'

export const PinInput = defineStyleConfig({
  baseStyle: {
    fontFamily: 'mono',
    bg: 'surface.paper',
    color: 'ink',
    border: '1px solid',
    borderColor: 'border',
    fontWeight: 600,
    textAlign: 'center',
    transition: 'all 0.15s ease',
    _hover: { borderColor: 'slate.300' },
    _focusVisible: {
      borderColor: 'accent',
      boxShadow: 'focus',
    },
    _invalid: {
      borderColor: 'danger',
      boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.18)',
    },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  sizes: {
    sm: { h: '32px', w: '32px', fontSize: '14px', borderRadius: 'sm' },
    md: { h: '40px', w: '40px', fontSize: '16px', borderRadius: 'sm' },
    lg: { h: '48px', w: '48px', fontSize: '18px', borderRadius: 'md' },
  },
  defaultProps: { size: 'md' },
})
