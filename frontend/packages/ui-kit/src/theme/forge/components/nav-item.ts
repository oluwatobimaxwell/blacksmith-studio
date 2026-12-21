import { defineStyleConfig } from '@chakra-ui/react'
import type { NavItemStyleProps } from '../../components/nav-item'
import { focusOutline, stateTransition } from './shared'

/** The site's `.nv.on::before`: a 2px green bar on the sidebar's edge. */
const activeBar = {
  content: '""',
  position: 'absolute',
  left: '-12px',
  top: '50%',
  transform: 'translateY(-50%)',
  width: '2px',
  height: '20px',
  bg: 'brand',
  borderRadius: '2px',
}

const rail = ({ isActive }: NavItemStyleProps) =>
  isActive
    ? { color: 'ink', bg: 'surface.raised' }
    : { color: 'ink.faint', bg: 'transparent', _hover: { color: 'ink' } }

/** A sidebar beside the page, such as the studio's: every row in ink, the one hovered washed, the active raised. */
const canvas = ({ isActive }: NavItemStyleProps) =>
  isActive
    ? { color: 'ink', bg: 'surface.raised' }
    : { color: 'ink', bg: 'transparent', _hover: { bg: 'surface.subtle' } }

/**
 * The site's `.nv`: 13.5px at 8px 10px, 8px corners, the active row raised
 * with ink text. On the rail a row is faint until hovered; on the canvas,
 * a sidebar beside the page, it is in ink, as Claude's sidebar is.
 */
export const NavItem = defineStyleConfig({
  baseStyle: ({ isActive, iconOnly }: NavItemStyleProps) => ({
    ...stateTransition,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: '10px',
    px: '10px',
    py: '8px',
    borderRadius: 'sm',
    fontSize: '13.5px',
    fontWeight: isActive ? 500 : 400,
    letterSpacing: '-0.005em',
    cursor: 'pointer',
    position: 'relative',
    _focusVisible: focusOutline,
    _before: isActive ? activeBar : undefined,
    '& .chakra-nav-item__icon svg': {
      width: iconOnly ? '17px' : '15px',
      height: iconOnly ? '17px' : '15px',
    },
  }),
  variants: { rail, canvas },
  defaultProps: { variant: 'rail' },
})
