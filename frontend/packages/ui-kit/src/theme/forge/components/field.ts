import { focusOutline } from './shared'

/**
 * The look every forge text field shares: paper fill, a hairline that
 * firms up on hover, and the focus outline on focus.
 */
export const fieldOutline = {
  bg: 'surface.paper',
  border: '1px solid',
  borderColor: 'border.subtle',
  borderRadius: 'md',
  transitionProperty: 'border-color, box-shadow',
  transitionDuration: 'fast',
  transitionTimingFunction: 'standard',
  _hover: { borderColor: 'border' },
  _focusVisible: { ...focusOutline, borderColor: 'border' },
  _invalid: {
    borderColor: 'danger',
    boxShadow: 'none',
  },
}

export const fieldBase = {
  fontFamily: 'body',
  color: 'ink',
  _placeholder: { color: 'ink.faint' },
  _disabled: { opacity: 0.5, cursor: 'not-allowed' },
}

/** Heights match the button scale, so a field and its button line up. */
export const fieldSizes = {
  sm: { h: '32px', fontSize: '13px', px: '12px' },
  md: { h: '40px', fontSize: '14px', px: '14px' },
  lg: { h: '48px', fontSize: '15px', px: '16px' },
}
