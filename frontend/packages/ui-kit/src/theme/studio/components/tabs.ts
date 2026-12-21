import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { tabsAnatomy } from '@chakra-ui/anatomy'
import { Tabs as forge } from '../../forge/components/tabs'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(tabsAnatomy.keys)

/** Forge's tabs, the chosen one underlined in ink, as the tabs in a page's head are. */
export const Tabs = defineMultiStyleConfig({
  ...forge,
  variants: {
    ...forge.variants,
    line: definePartsStyle({
      ...forge.variants?.line,
      tab: { ...forge.variants?.line?.tab, _selected: { color: 'ink', borderColor: 'ink' } },
    }),
  },
})
