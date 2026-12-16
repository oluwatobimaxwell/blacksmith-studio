import { tabsAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { focusOutline, liftedShadow, stateTransition, wellShadow } from './shared'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(tabsAnatomy.keys)

const baseStyle = definePartsStyle({
  tab: {
    ...stateTransition,
    fontFamily: 'body',
    fontSize: '13px',
    fontWeight: 500,
    color: 'ink.faint',
    letterSpacing: 'normal',
    px: '14px',
    py: '10px',
    _hover: { color: 'ink' },
    _selected: { color: 'ink' },
    _focusVisible: focusOutline,
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
  },
  tabpanel: { px: 0, py: '20px' },
})

const line = definePartsStyle({
  tablist: {
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
    gap: '4px',
  },
  tab: {
    borderBottom: '2px solid',
    borderColor: 'transparent',
    marginBottom: '-1px',
    borderTopRadius: 'xs',
    _selected: { color: 'ink', borderColor: 'brand' },
  },
})

const pill = definePartsStyle({
  tablist: {
    display: 'inline-flex',
    gap: '4px',
    p: '5px',
    bg: 'surface.subtle',
    borderRadius: 'pill',
    boxShadow: wellShadow,
  },
  tab: {
    px: '14px',
    py: '6px',
    fontSize: '13px',
    borderRadius: 'pill',
    _selected: {
      color: 'ink',
      bg: 'surface.paper',
      boxShadow: liftedShadow,
    },
  },
})

/** The kit's own sizes: without them Chakra's default ones apply, and their `md` sets the tabs' text to 16px over the
 *  13px above. */
const sizes = {
  sm: definePartsStyle({ tab: { fontSize: '12px', px: '10px', py: '6px' } }),
  md: definePartsStyle({ tab: { fontSize: '13px', px: '14px', py: '10px' } }),
  lg: definePartsStyle({ tab: { fontSize: '14px', px: '16px', py: '12px' } }),
}

export const Tabs = defineMultiStyleConfig({
  baseStyle,
  sizes,
  variants: { line, pill },
  defaultProps: { size: 'md', variant: 'line', colorScheme: undefined },
})
