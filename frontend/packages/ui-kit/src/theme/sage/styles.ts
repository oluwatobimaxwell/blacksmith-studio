import { styles as forgeStyles } from '../forge/styles'

const { global: forgeGlobal } = forgeStyles

/** Forge's global styles, with a faint green glow behind the page. */
export const styles = {
  global: {
    ...forgeGlobal,
    body: {
      ...forgeGlobal.body,
      bgImage: 'var(--chakra-colors-surface-wash)',
      bgAttachment: 'fixed',
    },
  },
}
