import { defineStyleConfig } from '@chakra-ui/react'

export const Button = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontWeight: 500,
    letterSpacing: 'normal',
    borderRadius: 'sm',
    border: '1px solid transparent',
    gap: 1.5,
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
    },
    _disabled: {
      opacity: 0.5,
      cursor: 'not-allowed',
    },
  },
  sizes: {
    xs: {
      h: '28px',
      fontSize: '12px',
      px: '10px',
      gap: 1,
    },
    sm: {
      h: '36px',
      fontSize: '13px',
      px: '14px',
    },
    md: {
      h: '40px',
      fontSize: '14px',
      px: '18px',
    },
    lg: {
      h: '48px',
      fontSize: '15px',
      px: '22px',
    },
  },
  variants: {
    primary: {
      bg: 'accent',
      color: 'white',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      _dark: {
        color: 'black',
      },
      _hover: {
        bg: 'accent.hover',
        _disabled: { bg: 'accent' },
      },
      _active: { bg: 'accent.hover' },
    },
    secondary: {
      bg: 'surface.paper',
      color: 'ink',
      borderColor: 'border',
      _hover: { bg: 'surface.subtle', _disabled: { bg: 'surface.paper' } },
      _active: { bg: 'surface.subtle' },
    },
    soft: {
      bg: 'accent.soft',
      color: 'accent.text',
      borderColor: 'accent.line',
      _hover: { bg: 'accent.line' },
      _active: { bg: 'accent.line' },
    },
    subtle: {
      bg: 'surface.paper',
      color: 'ink.muted',
      borderColor: 'border',
      boxShadow: 'xs',
      _hover: { bg: 'surface.subtle', color: 'ink.subtle' },
      _active: { bg: 'surface.subtle' },
    },
    // No fill, no border, no shadow until it is hovered — for an
    // affordance that should be reachable without being another chip
    // on the page. `ghost` was in the kit's `ButtonVariant` union
    // without ever being defined here, so it fell through to Chakra's
    // own gray-scale ghost; this states it in the kit's tokens.
    ghost: {
      bg: 'transparent',
      color: 'ink.muted',
      borderColor: 'transparent',
      boxShadow: 'none',
      _hover: { bg: 'surface.subtle', color: 'ink' },
      _active: { bg: 'surface.subtle', color: 'ink' },
    },
    // Type that behaves like a control: no fill, no border, no shadow.
    // The sprint redesign had four hand-rolled `Box as="button"` copies
    // of this before it existed, each re-declaring its own hover
    // underline and focus ring.
    link: {
      bg: 'transparent',
      color: 'ink',
      border: 'none',
      boxShadow: 'none',
      h: 'auto',
      minW: 0,
      px: 0,
      py: 0,
      fontWeight: 500,
      _hover: { textDecoration: 'underline', bg: 'transparent' },
      _active: { bg: 'transparent' },
      _disabled: { textDecoration: 'none' },
    },
    danger: {
      bg: 'danger',
      color: 'white',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      _hover: {
        bg: '#b91c1c',
        _disabled: { bg: 'danger' },
      },
      _active: { bg: '#b91c1c' },
    },
  },
  defaultProps: {
    variant: 'primary',
    size: 'md',
  },
})
