import { defineStyleConfig } from '@chakra-ui/react'
import type { NavItemStyleProps } from '../../components/nav-item'
import { NavItem as forge } from '../../forge/components/nav-item'

const canvas = ({ isActive }: NavItemStyleProps) => ({
  color: 'ink',
  bg: isActive ? 'border' : 'transparent',
  _hover: isActive ? undefined : { bg: 'border.subtle' },
})

/** Forge's rows at 14px and 32px tall, the open one told by its fill alone. */
export const NavItem = defineStyleConfig({
  ...forge,
  baseStyle: (props: NavItemStyleProps) => ({
    ...forge.baseStyle?.(props),
    minH: '32px',
    px: '8px',
    py: '4px',
    fontSize: '14px',
    fontWeight: 400,
    lineHeight: '20px',
    letterSpacing: 'normal',
    _before: undefined,
  }),
  variants: { ...forge.variants, canvas },
})
