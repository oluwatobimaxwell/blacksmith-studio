import { menuAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Menu as classic } from '../../components/menu'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(menuAnatomy.keys)

const classicParts = classic.baseStyle as Record<string, Record<string, unknown>>

/** The site's dropdown: paper, 18px corners, the float shadow, no border.
 *  The classic safety rails (viewport cap, scroll) carry over. */
export const Menu = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    ...classicParts,
    list: {
      ...classicParts.list,
      bg: 'surface.paper',
      border: 'none',
      _dark: {},
      borderRadius: '18px',
      boxShadow: 'float',
      p: '6px',
    },
    item: {
      ...classicParts.item,
      borderRadius: '12px',
      px: '12px',
      transitionProperty: 'background-color',
      transitionDuration: 'fast',
      transitionTimingFunction: 'standard',
      _hover: { bg: 'surface.subtle' },
      _focus: { bg: 'surface.subtle' },
      _active: { bg: 'surface.subtle' },
    },
    groupTitle: {
      ...classicParts.groupTitle,
      fontWeight: 500,
      color: 'ink.faint',
      letterSpacing: '0.08em',
      px: '12px',
    },
    divider: { ...classicParts.divider, mx: '6px' },
  }),
})
