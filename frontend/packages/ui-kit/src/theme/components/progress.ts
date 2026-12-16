import { progressAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(progressAnatomy.keys)

const baseStyle = definePartsStyle({
  track: {
    bg: 'surface.subtle',
    borderRadius: 'full',
  },
  filledTrack: {
    bg: 'accent',
    transition: 'width 0.25s ease',
  },
  label: {
    fontFamily: 'mono',
    fontSize: '11px',
    fontWeight: 600,
    color: 'ink.muted',
  },
})

const sizes = {
  xs: definePartsStyle({ track: { h: '2px' } }),
  sm: definePartsStyle({ track: { h: '4px' } }),
  md: definePartsStyle({ track: { h: '6px' } }),
  lg: definePartsStyle({ track: { h: '8px' } }),
}

export const Progress = defineMultiStyleConfig({
  baseStyle,
  sizes,
  defaultProps: { size: 'sm' },
})
