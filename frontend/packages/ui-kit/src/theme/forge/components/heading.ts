import { defineStyleConfig } from '@chakra-ui/react'

/**
 * Weight 500 at every size, tight tracking that tightens as the size
 * grows, and balanced wrapping. `xl` is the in-app page title (28px);
 * `lg` the panel title.
 */
export const Heading = defineStyleConfig({
  baseStyle: {
    fontFamily: 'heading',
    color: 'ink',
    fontWeight: 500,
    letterSpacing: '-0.02em',
    lineHeight: 'snug',
    textWrap: 'balance',
  },
  sizes: {
    sm: { fontSize: '14px', letterSpacing: '-0.01em', lineHeight: 'snug' },
    md: { fontSize: '17px', letterSpacing: '-0.02em', lineHeight: 'snug' },
    lg: { fontSize: '20px', letterSpacing: '-0.02em', lineHeight: 'snug' },
    xl: { fontSize: '28px', letterSpacing: '-0.03em', lineHeight: '1.2' },
    '2xl': { fontSize: '36px', letterSpacing: '-0.035em', lineHeight: 'tight' },
    '3xl': { fontSize: '48px', letterSpacing: '-0.04em', lineHeight: 'tight' },
    '4xl': { fontSize: '64px', letterSpacing: '-0.045em', lineHeight: 'none' },
  },
  defaultProps: { size: 'lg' },
})
