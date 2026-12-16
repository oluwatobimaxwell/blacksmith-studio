import { tableAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Table as classic } from '../../components/table'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(tableAnatomy.keys)

const hairline = { borderBottom: '1px solid', borderColor: 'border.subtle' }

/**
 * The site's `.ctab`: mono uppercase column labels in faint ink, 14px
 * rows in muted ink on hairlines, numbers in mono at full ink.
 *
 * Chakra's own `simple` variant and `md` size are merged under the
 * kit's, and a variant beats the base style, so the look is stated
 * there rather than in `baseStyle`.
 */
export const Table = defineMultiStyleConfig({
  baseStyle: classic.baseStyle,
  sizes: {
    ...classic.sizes,
    sm: definePartsStyle({
      th: { px: '12px', py: '10px', fontSize: '11px' },
      td: { px: '12px', py: '10px', fontSize: '14px' },
    }),
    md: definePartsStyle({
      th: { px: '16px', py: '12px', fontSize: '11px' },
      td: { px: '16px', py: '14px', fontSize: '14px' },
    }),
  },
  variants: {
    simple: definePartsStyle({
      th: {
        ...hairline,
        fontWeight: 400,
        color: 'ink.faint',
        letterSpacing: '0.08em',
      },
      td: {
        ...hairline,
        color: 'ink.muted',
        '&[data-is-numeric=true]': { fontFamily: 'mono', color: 'ink' },
      },
      // Hairlines between rows: the frame closes the last one.
      tbody: { '& tr:last-of-type td': { borderBottom: 'none' } },
      caption: { color: 'ink.faint' },
    }),
  },
  defaultProps: classic.defaultProps,
})
