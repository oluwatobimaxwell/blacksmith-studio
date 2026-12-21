import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

export const segmentedControlParts = ['well', 'indicator', 'segment', 'label'] as const

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(segmentedControlParts)

/**
 * The kit `SegmentedControl`. `segment[data-lifted]` is the active
 * segment painting the pill itself, before the sliding indicator has
 * been measured. The `quiet` variant is a softly tinted track with
 * small corners and a borderless pill, for a switch that sits in
 * chrome such as a sidebar.
 */
export const SegmentedControl = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    well: {
      borderRadius: 'full',
      border: '1px solid',
      borderColor: 'border.subtle',
      bg: 'surface.canvas',
      p: '3px',
      gap: '3px',
    },
    indicator: {
      top: '3px',
      bottom: '3px',
      borderRadius: 'full',
      bg: 'surface.paper',
      boxShadow: 'sm',
      border: '1px solid',
      borderColor: 'border.subtle',
    },
    segment: {
      borderRadius: 'full',
      bg: 'transparent',
      color: 'ink.muted',
      boxShadow: 'none',
      border: '1px solid',
      borderColor: 'transparent',
      cursor: 'pointer',
      transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
      _selected: { color: 'ink' },
      '&[data-lifted]': {
        bg: 'surface.paper',
        boxShadow: 'sm',
        borderColor: 'border.subtle',
      },
      '&:not([aria-selected=true]):not([aria-disabled=true]):hover': {
        color: 'ink',
        bg: 'surface.paper',
        opacity: 0.7,
      },
      _disabled: { opacity: 0.5, cursor: 'not-allowed' },
      _focusVisible: { outline: 'none', boxShadow: 'ring' },
    },
    label: {
      fontWeight: 500,
      '[aria-selected=true] > &': { fontWeight: 600 },
    },
  }),
  sizes: {
    xs: definePartsStyle({ segment: { px: 'sm', py: '3px', gap: 'xs', minH: '24px' }, label: { fontSize: '11.5px' } }),
    sm: definePartsStyle({ segment: { px: 'md', py: '6px', gap: 'xs', minH: '30px' }, label: { fontSize: '12.5px' } }),
    md: definePartsStyle({ segment: { px: 'lg', py: 'sm', gap: 'xs', minH: '36px' }, label: { fontSize: '13.5px' } }),
    lg: definePartsStyle({ segment: { px: 'lg', py: '10px', gap: 'sm', minH: '44px' }, label: { fontSize: '14.5px' } }),
  },
  variants: {
    well: {},
    quiet: definePartsStyle({
      well: {
        borderRadius: 'md',
        border: 'none',
        boxShadow: 'none',
        bg: 'blackAlpha.50',
        p: '2px',
        gap: '2px',
        _dark: { bg: 'whiteAlpha.50' },
      },
      indicator: {
        top: '2px',
        bottom: '2px',
        borderRadius: 'sm',
        border: 'none',
        bg: 'surface.paper',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(0, 0, 0, 0.04)',
        _dark: { bg: 'whiteAlpha.100', boxShadow: 'none' },
      },
      segment: {
        borderRadius: 'sm',
        border: 'none',
        '&[data-lifted]': {
          bg: 'surface.paper',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(0, 0, 0, 0.04)',
          _dark: { bg: 'whiteAlpha.100', boxShadow: 'none' },
        },
        '&:not([aria-selected=true]):not([aria-disabled=true]):hover': { bg: 'transparent', opacity: 1 },
      },
      label: { '[aria-selected=true] > &': { fontWeight: 500 } },
    }),
  },
  defaultProps: { size: 'sm', variant: 'well' },
})
