import { statAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(statAnatomy.keys)

const baseStyle = definePartsStyle({
  container: {
    fontFamily: 'body',
  },
  label: {
    fontFamily: 'body',
    fontSize: '11px',
    color: 'ink.muted',
    fontWeight: 500,
    letterSpacing: 'normal',
  },
  number: {
    fontFamily: 'mono',
    fontSize: '24px',
    fontWeight: 600,
    color: 'ink',
    letterSpacing: '-0.02em',
    lineHeight: 'snug',
  },
  helpText: {
    fontFamily: 'body',
    fontSize: '11.5px',
    color: 'ink.muted',
    mt: '2px',
  },
  icon: {},
})

export const Stat = defineMultiStyleConfig({ baseStyle })
