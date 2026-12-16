import { defineStyleConfig, type StyleFunctionProps } from '@chakra-ui/react'

/** What `NavItem` hands its style config besides the tone. */
export interface NavItemStyleProps extends Partial<StyleFunctionProps> {
  isActive?: boolean
  /** No label: the collapsed rail's 40px icon button. */
  iconOnly?: boolean
}

const activeBar = {
  content: '""',
  position: 'absolute',
  left: '-12px',
  top: '50%',
  transform: 'translateY(-50%)',
  width: '3px',
  height: '14px',
  bg: 'accent',
  borderRadius: '0 2px 2px 0',
  boxShadow: 'none',
}

/** The kit `NavItem`: `variant` is its tone. */
export const NavItem = defineStyleConfig({
  baseStyle: ({ isActive }: NavItemStyleProps) => ({
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 'sm',
    px: '9px',
    py: '7px',
    borderRadius: 'md',
    fontSize: '12px',
    fontWeight: isActive ? 700 : 600,
    letterSpacing: 'normal',
    cursor: 'pointer',
    position: 'relative',
    transition: 'all 0.15s ease',
    _focusVisible: { outline: 'none', boxShadow: 'focus' },
    _before: isActive ? activeBar : undefined,
  }),
  variants: {
    rail: ({ isActive }: NavItemStyleProps) =>
      isActive
        ? { color: 'ink', bg: 'surface.subtle' }
        : {
            color: 'ink.muted',
            bg: 'transparent',
            _hover: { bg: 'surface.subtle', color: 'ink' },
          },
    canvas: ({ isActive }: NavItemStyleProps) =>
      isActive
        ? { color: 'accent', bg: 'accent.soft' }
        : {
            color: 'ink.subtle',
            bg: 'transparent',
            _hover: { bg: 'surface.subtle', color: 'ink' },
          },
  },
  defaultProps: { variant: 'rail' },
})
