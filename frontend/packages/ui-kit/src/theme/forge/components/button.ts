import { defineStyleConfig } from '@chakra-ui/react'
import { focusOutline } from './shared'

/**
 * The site's buttons: fully round, weight 500, and three looks.
 * `primary` is the site's solid, `secondary` its ghost and `subtle` its
 * quiet. `soft` and `danger` keep their meaning.
 */
export const Button = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontWeight: 500,
    letterSpacing: 'normal',
    borderRadius: 'pill',
    border: '1px solid transparent',
    gap: 2,
    whiteSpace: 'nowrap',
    transitionProperty: 'opacity, background-color, border-color, color, transform',
    transitionDuration: 'fast',
    transitionTimingFunction: 'standard',
    _active: { transform: 'scale(0.98)' },
    _focusVisible: focusOutline,
    _disabled: {
      opacity: 0.5,
      cursor: 'not-allowed',
      _active: { transform: 'none' },
    },
  },
  sizes: {
    xs: { h: '28px', fontSize: '12px', px: '10px', gap: 1 },
    sm: { h: '32px', fontSize: '13px', px: '12px', gap: 1.5 },
    md: { h: '40px', fontSize: '14px', px: '16px' },
    lg: { h: '48px', fontSize: '15px', px: '24px' },
  },
  variants: {
    primary: {
      bg: 'action',
      color: 'action.contrast',
      _hover: { opacity: 0.86, _disabled: { opacity: 0.5 } },
    },
    secondary: {
      bg: 'transparent',
      color: 'ink',
      borderColor: 'border',
      _hover: { borderColor: 'ink.faint', _disabled: { borderColor: 'border' } },
    },
    subtle: {
      bg: 'transparent',
      color: 'ink.muted',
      _hover: { color: 'ink', _disabled: { color: 'ink.muted' } },
    },
    soft: {
      bg: 'accent.soft',
      color: 'accent.text',
      borderColor: 'accent.line',
      _hover: { borderColor: 'ink.faint', _disabled: { borderColor: 'accent.line' } },
    },
    ghost: {
      bg: 'transparent',
      color: 'ink.muted',
      _hover: { bg: 'surface.subtle', color: 'ink', _disabled: { bg: 'transparent' } },
    },
    link: {
      bg: 'transparent',
      color: 'ink',
      border: 'none',
      borderRadius: 'xs',
      h: 'auto',
      minW: 0,
      px: 0,
      py: 0,
      _hover: { textDecoration: 'underline' },
      _active: { transform: 'none' },
      _disabled: { textDecoration: 'none' },
    },
    danger: {
      bg: 'danger',
      color: 'accent.contrast',
      // Keeps its fill when a disabled one is hovered; without it the fill resets and only the white label is left.
      _hover: { opacity: 0.86, _disabled: { opacity: 0.5, bg: 'danger' } },
    },
  },
  defaultProps: {
    variant: 'primary',
    size: 'md',
  },
})
