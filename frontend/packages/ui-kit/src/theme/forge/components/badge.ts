import { defineStyleConfig } from '@chakra-ui/react'
import { statusIntents, statusPill } from './status-pill'

export const Badge = defineStyleConfig({
  baseStyle: {
    ...statusPill,
    display: 'inline-flex',
    alignItems: 'center',
    whiteSpace: 'nowrap',
  },
  // `sm` is the site's pill exactly; the others step either side of it.
  sizes: {
    xs: { fontSize: '9px', px: '6px', py: '2px' },
    sm: { fontSize: '10px', px: '8px', py: '3px' },
    md: { fontSize: '11px', px: '10px', py: '4px' },
    lg: { fontSize: '12px', px: '12px', py: '5px' },
  },
  variants: statusIntents,
  defaultProps: { variant: 'neutral', size: 'sm' },
})
