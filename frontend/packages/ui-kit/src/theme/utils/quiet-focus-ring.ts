import { focusOutline } from '../forge/components/shared'
import { isForgeBased } from '../theme-name'

/**
 * Focus for small in-row controls. Classic draws a faint grey ring in
 * place of the outline; forge draws the 2px focus outline every
 * interactive element shows.
 */
export const quietFocusRing = isForgeBased ? focusOutline : { outline: 'none', boxShadow: 'ring' }
