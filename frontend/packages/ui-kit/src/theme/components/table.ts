import { tableAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(tableAnatomy.keys)

const baseStyle = definePartsStyle({
  table: {
    fontFamily: 'body',
    borderCollapse: 'separate',
    borderSpacing: 0,
    width: '100%',
  },
  th: {
    fontFamily: 'mono',
    fontSize: '10.5px',
    fontWeight: 600,
    color: 'ink.muted',
    textTransform: 'uppercase',
    letterSpacing: 'wider',
    px: '14px',
    py: '10px',
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
    textAlign: 'left',
    bg: 'transparent',
  },
  td: {
    fontFamily: 'body',
    fontSize: '13px',
    color: 'ink.subtle',
    px: '14px',
    py: '12px',
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
    letterSpacing: 'normal',
  },
  tr: {
    transition: 'background 0.1s ease',
  },
  caption: {
    fontFamily: 'body',
    fontSize: '12px',
    color: 'ink.muted',
    pt: '12px',
  },
})

const sizes = {
  sm: definePartsStyle({
    th: { px: '10px', py: '8px', fontSize: '10px' },
    td: { px: '10px', py: '8px', fontSize: '12px' },
  }),
  md: definePartsStyle({
    th: { px: '14px', py: '10px' },
    td: { px: '14px', py: '12px' },
  }),
  lg: definePartsStyle({
    th: { px: '16px', py: '12px' },
    td: { px: '16px', py: '14px' },
  }),
}

const simple = definePartsStyle({})

export const Table = defineMultiStyleConfig({
  baseStyle,
  sizes,
  variants: { simple },
  defaultProps: {
    variant: 'simple',
    size: 'md',
  },
})
