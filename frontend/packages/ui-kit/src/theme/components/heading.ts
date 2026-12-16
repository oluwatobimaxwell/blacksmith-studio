import { defineStyleConfig } from '@chakra-ui/react'

export const Heading = defineStyleConfig({
  baseStyle: {
    fontFamily: 'heading',
    color: 'ink',
    fontWeight: 600,
    letterSpacing: 'tight',
    lineHeight: 'snug',
  },
  sizes: {
    sm: { fontSize: '14px', letterSpacing: '-0.01em', lineHeight: 'snug' },
    md: { fontSize: '17px', letterSpacing: 'snug', lineHeight: 'snug' },
    lg: { fontSize: '20px', letterSpacing: '-0.022em', lineHeight: 'snug' },
    xl: { fontSize: '24px', letterSpacing: 'tight', lineHeight: 'snug' },
    '2xl': { fontSize: '36px', letterSpacing: '-0.035em', lineHeight: 'tight' },
    '3xl': { fontSize: '48px', letterSpacing: '-0.04em', lineHeight: 'tight' },
    '4xl': { fontSize: '64px', letterSpacing: '-0.045em', lineHeight: 'none' },
  },
  defaultProps: {
    size: 'lg',
  },
})
