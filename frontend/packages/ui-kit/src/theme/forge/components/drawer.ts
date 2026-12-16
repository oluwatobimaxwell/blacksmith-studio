import { drawerAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Drawer as classic } from '../../components/drawer'
import { focusOutline } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(drawerAnatomy.keys)

const classicParts = classic.baseStyle as Record<string, Record<string, unknown>>

/** The float shadow; the 16px corners go on the inner edge only, which
 *  depends on placement, so `DrawerContent` sets those. */
export const Drawer = defineMultiStyleConfig({
  baseStyle: definePartsStyle({
    ...classicParts,
    dialog: { ...classicParts.dialog, boxShadow: 'float' },
    header: {
      ...classicParts.header,
      fontWeight: 500,
      letterSpacing: '-0.02em',
    },
    closeButton: {
      ...classicParts.closeButton,
      borderRadius: 'pill',
      _focusVisible: focusOutline,
    },
  }),
})
