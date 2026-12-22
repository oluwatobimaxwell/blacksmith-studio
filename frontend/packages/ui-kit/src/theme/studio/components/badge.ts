import { defineStyleConfig } from '@chakra-ui/react'
import { Badge as forge } from '../../forge/components/badge'

/** Forge's pills in the body's type, as the words are written: no small capitals, no mono. */
export const Badge = defineStyleConfig({
  ...forge,
  baseStyle: {
    ...forge.baseStyle,
    fontFamily: 'body',
    textTransform: 'none',
    letterSpacing: 'normal',
    fontWeight: 500,
  },
  sizes: {
    xs: { fontSize: '11px', px: '6px', py: '1px' },
    sm: { fontSize: '12px', px: '8px', py: '2px' },
    md: { fontSize: '13px', px: '10px', py: '3px' },
    lg: { fontSize: '14px', px: '12px', py: '4px' },
  },
})
