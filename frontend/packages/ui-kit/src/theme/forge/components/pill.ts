import { defineStyleConfig } from '@chakra-ui/react'
import { focusOutline, stateTransition } from './shared'
import { statusIntents, statusPill } from './status-pill'

const tonal = (intent: keyof typeof statusIntents) => ({
  ...statusPill,
  ...statusIntents[intent],
})

/**
 * Toggle pills (`rest` / `active`) take the site's ghost and solid
 * looks; the tonal ones are the site's status pill.
 */
export const Pill = defineStyleConfig({
  baseStyle: {
    ...stateTransition,
    fontFamily: 'body',
    fontWeight: 500,
    letterSpacing: '-0.005em',
    lineHeight: '1',
    borderRadius: 'pill',
    border: '1px solid',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 1.5,
    userSelect: 'none',
    _focusVisible: focusOutline,
    _disabled: {
      opacity: 0.5,
      cursor: 'not-allowed',
      _hover: { bg: 'inherit', borderColor: 'inherit', color: 'inherit' },
    },
  },
  sizes: {
    sm: { fontSize: '11.5px', px: '10px', py: '4px' },
    md: { fontSize: '13px', px: '12px', py: '6px' },
  },
  variants: {
    rest: {
      bg: 'transparent',
      color: 'ink.muted',
      borderColor: 'border',
      cursor: 'pointer',
      _hover: { borderColor: 'ink.faint', color: 'ink' },
    },
    active: {
      bg: 'brand',
      color: 'brand.contrast',
      borderColor: 'brand',
      cursor: 'pointer',
    },
    primary: tonal('primary'),
    success: tonal('success'),
    warning: tonal('warning'),
    danger: tonal('danger'),
    neutral: tonal('neutral'),
  },
  defaultProps: { variant: 'rest', size: 'sm' },
})
