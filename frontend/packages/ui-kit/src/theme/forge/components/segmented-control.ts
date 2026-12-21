import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { SegmentedControl as classic, segmentedControlParts } from '../../components/segmented-control'
import { focusOutline, liftedShadow, stateTransition, wellShadow } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(segmentedControlParts)

/** The site's well: a recessed pill track, the active item lifted to paper. */
export const SegmentedControl = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    well: {
      borderRadius: 'pill',
      bg: 'surface.subtle',
      boxShadow: wellShadow,
      p: '5px',
      gap: '4px',
    },
    indicator: {
      top: '5px',
      bottom: '5px',
      borderRadius: 'pill',
      bg: 'surface.paper',
      boxShadow: liftedShadow,
    },
    segment: {
      ...stateTransition,
      borderRadius: 'pill',
      bg: 'transparent',
      color: 'ink.faint',
      cursor: 'pointer',
      _selected: { color: 'ink' },
      '&[data-lifted]': { bg: 'surface.paper', boxShadow: liftedShadow },
      '&:not([aria-selected=true]):not([aria-disabled=true]):hover': { color: 'ink' },
      _disabled: { opacity: 0.5, cursor: 'not-allowed' },
      _focusVisible: focusOutline,
    },
    label: { fontWeight: 500 },
  }),
  sizes: classic.sizes,
  variants: classic.variants,
  defaultProps: { size: 'sm', variant: 'well' },
})
