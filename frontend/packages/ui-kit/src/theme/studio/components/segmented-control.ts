import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { segmentedControlParts } from '../../components/segmented-control'
import { SegmentedControl as forge } from '../../forge/components/segmented-control'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(segmentedControlParts)

const CORNERS = { borderRadius: '6px' }

/** Forge's well with small corners and a 2px edge, so `xs` stands as tall as the buttons beside it. */
export const SegmentedControl = defineMultiStyleConfig({
  ...forge,
  baseStyle: definePartsStyle({
    ...forge.baseStyle,
    well: { ...forge.baseStyle?.well, borderRadius: 'sm', p: '2px', gap: '2px' },
    indicator: { ...forge.baseStyle?.indicator, ...CORNERS, top: '2px', bottom: '2px', bg: 'surface.raised' },
    segment: { ...forge.baseStyle?.segment, ...CORNERS },
  }),
})
