import { defineStyleConfig } from '@chakra-ui/react'

export const Badge = defineStyleConfig({
  baseStyle: {
    fontFamily: 'mono',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: 'wider',
    borderRadius: 'full',
    border: '1px solid',
    display: 'inline-flex',
    alignItems: 'center',
    lineHeight: 'normal',
  },
  // The type and padding used to sit in `baseStyle`, which made `size`
  // silently inert: forty call-sites passed `size="sm"` and every badge
  // in the app rendered at one fixed size regardless. `sm` repeats
  // those exact values and is the default, so nothing that exists
  // changes — the other three are what the prop was always promising.
  sizes: {
    xs: { fontSize: '9px', px: '6px', py: '2px' },
    sm: { fontSize: '10px', px: '9px', py: '3px' },
    md: { fontSize: '11px', px: '11px', py: '4px' },
    lg: { fontSize: '12px', px: '14px', py: '5px' },
  },
  variants: {
    primary: {
      bg: 'accent.soft',
      color: 'accent.text',
      borderColor: 'accent.line',
    },
    success: {
      bg: 'success.soft',
      color: 'success',
      borderColor: 'success.line',
    },
    warning: {
      bg: 'warning.soft',
      color: 'warning',
      borderColor: 'warning.line',
    },
    danger: {
      bg: 'danger.soft',
      color: 'danger',
      borderColor: 'danger.line',
    },
    neutral: {
      bg: 'surface.subtle',
      color: 'ink.subtle',
      borderColor: 'border',
    },
  },
  defaultProps: {
    variant: 'neutral',
    size: 'sm',
  },
})
