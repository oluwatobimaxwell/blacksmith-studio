import { defineStyleConfig } from '@chakra-ui/react'
import { Text as classic } from '../../components/text'

/** Dense UI sizes stay; `prose` takes the site's body, `lede` its lead
 *  and `eyebrow` its mono label. */
export const Text = defineStyleConfig({
  baseStyle: classic.baseStyle,
  variants: {
    body: { fontSize: '14px', color: 'ink' },
    muted: { fontSize: '13px', color: 'ink.muted' },
    prose: {
      fontSize: '16px',
      color: 'ink.subtle',
      lineHeight: 'body',
    },
    lede: {
      fontFamily: 'body',
      fontSize: '18px',
      color: 'ink.muted',
      lineHeight: 'normal',
      fontWeight: 400,
    },
    mono: {
      fontFamily: 'mono',
      fontSize: '12.5px',
      color: 'ink.subtle',
    },
    eyebrow: {
      fontFamily: 'mono',
      fontSize: '11px',
      color: 'ink.faint',
      fontWeight: 500,
      textTransform: 'uppercase',
      letterSpacing: 'widest',
    },
  },
  defaultProps: { variant: 'body' },
})
