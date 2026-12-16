import { styles as classicStyles } from '../styles'

const { global: classicGlobal } = classicStyles

export const styles = {
  global: {
    ...classicGlobal,
    body: {
      ...classicGlobal.body,
      bg: 'surface.canvas',
      color: 'ink',
      lineHeight: 'body',
      fontFeatureSettings: `"cv11", "ss01"`,
    },
    ':focus-visible': {
      outlineWidth: '2px',
      outlineStyle: 'solid',
      outlineColor: 'focus',
      outlineOffset: '3px',
    },
    // Native bars stay hidden (the house rule in classic), so these
    // colours only show where a surface opts back in with
    // `scrollbarWidth: 'thin'`.
    '*': {
      ...classicGlobal['*'],
      scrollbarColor: 'var(--chakra-colors-border) transparent',
    },
    '*::-webkit-scrollbar-thumb': {
      bg: 'border',
      borderRadius: 'pill',
    },
    '*::-webkit-scrollbar-track': {
      bg: 'transparent',
    },
    '::selection': {
      bg: 'selection',
      color: 'ink',
    },
  },
}
