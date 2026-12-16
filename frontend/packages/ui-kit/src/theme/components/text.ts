import { defineStyleConfig } from '@chakra-ui/react'

export const Text = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    color: 'ink',
    letterSpacing: 'normal',
    lineHeight: 'normal',
  },
  variants: {
    body: {
      fontSize: '14px',
      color: 'ink',
    },
    prose: {
      fontSize: '15.5px',
      color: 'ink.subtle',
      lineHeight: 'loose',
    },
    lede: {
      fontFamily: 'heading',
      fontSize: '17px',
      color: 'ink.muted',
      lineHeight: 'normal',
      fontWeight: 400,
    },
    muted: {
      fontSize: '13px',
      color: 'ink.muted',
    },
    mono: {
      fontFamily: 'mono',
      fontSize: '12.5px',
      color: 'ink.subtle',
    },
    eyebrow: {
      fontFamily: 'mono',
      fontSize: '11px',
      color: 'ink.muted',
      fontWeight: 500,
      textTransform: 'uppercase',
      letterSpacing: 'wider',
    },
  },
  defaultProps: {
    variant: 'body',
  },
})
