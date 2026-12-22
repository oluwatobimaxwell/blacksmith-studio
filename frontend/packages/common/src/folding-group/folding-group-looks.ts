import type { BoxProps, FlexProps } from '@chakra-ui/react'
import type { TextProps } from '@blacksmith/ui-kit'

interface FoldingGroupLook {
  section: BoxProps
  heading: FlexProps
  label: TextProps
  count: TextProps
  chevron: BoxProps
  fold: BoxProps
  body: BoxProps
}

/** In a card, over its rows: a soft band across it. */
export const BAND_LOOK: FoldingGroupLook = {
  section: { borderTopWidth: '1px', borderColor: 'border.subtle', _first: { borderTopWidth: 0 } },
  heading: { w: 'full', px: 'lg', py: 'sm', bg: 'surface.subtle', _hover: { bg: 'surface.raised' } },
  label: { fontSize: '12.5px', fontWeight: 600, color: 'ink' },
  count: { fontFamily: 'mono', fontSize: '11px', color: 'ink.faint' },
  chevron: {},
  fold: {},
  body: {},
}

/** On a page: a grey label, its chevron after it so the words line up with the rows. The fold cuts off what is outside
 *  it, so it reaches as far as a page row's hover does. */
export const PAGE_LOOK: FoldingGroupLook = {
  section: {},
  heading: { py: 'xs', gap: '6px', borderRadius: 'sm', color: 'ink.muted', _hover: { color: 'ink' } },
  label: { fontSize: '13px', fontWeight: 500, color: 'inherit' },
  count: { fontSize: '13px', color: 'ink.faint' },
  chevron: { order: 1 },
  fold: { mx: '-8px' },
  body: { px: '8px' },
}
