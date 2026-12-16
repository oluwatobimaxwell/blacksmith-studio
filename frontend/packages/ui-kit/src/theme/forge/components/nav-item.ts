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

const tone = ({ isActive }: NavItemStyleProps) =>
  isActive
    ? { color: 'ink', bg: 'surface.raised' }
    : { color: 'ink.faint', bg: 'transparent', _hover: { color: 'ink' } }

/**
 * The site's `.nv`: 13.5px at 8px 10px, 8px corners, faint until hovered,
 * the active row raised with ink text. Both tones look the same, since
 * the sidebar now follows the colour mode instead of assuming a dark rail.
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
  variants: { rail: tone, canvas: tone },
  defaultProps: { variant: 'rail' },
})
