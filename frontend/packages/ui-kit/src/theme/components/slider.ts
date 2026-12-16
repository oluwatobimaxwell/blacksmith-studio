import { sliderAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(sliderAnatomy.keys)

const baseStyle = definePartsStyle({
  track: {
    bg: 'surface.subtle',
  },
  filledTrack: {
    bg: 'accent',
  },
  thumb: {
    bg: 'surface.paper',
    border: '1.5px solid',
    borderColor: 'accent',
    boxShadow: '0 1px 3px rgba(17, 24, 39, 0.18)',
    transition: 'transform 0.15s ease',
    _focusVisible: {
      boxShadow: '0 1px 3px rgba(17, 24, 39, 0.18), var(--chakra-shadows-focus)',
    },
    _active: {
      transform: 'scale(1.1)',
    },
  },
  mark: {
    fontFamily: 'mono',
    fontSize: '10px',
    color: 'ink.muted',
  },
})

const sizes = {
  sm: definePartsStyle({
    track: { h: '3px' },
    thumb: { boxSize: '14px' },
  }),
  md: definePartsStyle({
    track: { h: '4px' },
    thumb: { boxSize: '16px' },
  }),
  lg: definePartsStyle({
    track: { h: '6px' },
    thumb: { boxSize: '20px' },
  }),
}

export const Slider = defineMultiStyleConfig({
  baseStyle,
  sizes,
  defaultProps: { size: 'md' },
})
