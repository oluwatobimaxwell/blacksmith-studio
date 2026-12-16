import { breadcrumbAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { focusOutline } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(breadcrumbAnatomy.keys)

/** The site's `.crumb`: mono 11.5px in the faint ink, the current page
 *  in full ink at a regular weight. */
export const Breadcrumb = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    link: {
      fontFamily: 'mono',
      fontSize: '11.5px',
      color: 'ink.faint',
      textDecoration: 'none',
      letterSpacing: 0,
      transitionProperty: 'color',
      transitionDuration: 'fast',
      transitionTimingFunction: 'standard',
      _hover: { color: 'ink', textDecoration: 'none' },
      _focusVisible: { ...focusOutline, borderRadius: 'xs' },
      '&[aria-current="page"]': {
        color: 'ink',
        fontWeight: 400,
        cursor: 'default',
        _hover: { color: 'ink' },
      },
    },
    separator: { color: 'ink.faint', mx: '8px' },
  }),
})
