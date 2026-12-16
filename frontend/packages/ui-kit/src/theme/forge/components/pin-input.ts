import { defineStyleConfig } from '@chakra-ui/react'
import { fieldOutline } from './field'

// The field look sits in `outline` rather than `baseStyle`: Chakra's own
// `outline` variant is the default and would otherwise paint over it.
export const PinInput = defineStyleConfig({
  baseStyle: {
    fontFamily: 'mono',
    color: 'ink',
    fontWeight: 500,
    textAlign: 'center',
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  sizes: {
    sm: { h: '32px', w: '32px', fontSize: '14px' },
    md: { h: '40px', w: '40px', fontSize: '16px' },
    lg: { h: '48px', w: '48px', fontSize: '18px' },
  },
  variants: { outline: fieldOutline },
  defaultProps: { variant: 'outline', size: 'md' },
})
