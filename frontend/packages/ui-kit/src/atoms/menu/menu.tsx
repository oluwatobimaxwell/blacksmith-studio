import { MenuList as ChakraMenuList, Portal, useMenuContext, type MenuListProps } from '@chakra-ui/react'
import { useReducedMotion } from 'framer-motion'
import { forwardRef } from 'react'
import { forgeEntrance } from '../../theme/forge/motion'
import { isForgeBased } from '../../theme/theme-name'
import { usePopoverLayer } from '../popover/popover-layer'
import { useOpenedOnce } from './use-opened-once'

export const MenuList = forwardRef<HTMLDivElement, MenuListProps>(function MenuList(props, ref) {
  const isReduced = useReducedMotion() ?? false
  const motionProps = isForgeBased ? { variants: forgeEntrance(isReduced) } : undefined
  // The list is put in its portal on first opening, not with the page. A menu that mounts with a modal around it
  // would otherwise reach for the modal's layer before the modal has made it, land on the body, and be hidden from
  // assistive tech with everything else outside the modal. Kept after, so it can animate shut.
  // Inside a popover, the list goes in the popover's box rather than on the body, so taking focus does not shut it.
  const hasOpened = useOpenedOnce(useMenuContext().isOpen)
  const popoverLayer = usePopoverLayer()
  if (!hasOpened) return null
  return (
    <Portal containerRef={popoverLayer ?? undefined}>
      {/* zIndex="popover" (1500) sits above Chakra's Modal (1400) so
       *  menus opened inside a Modal still render on top. Callers
       *  can still override via props. */}
      <ChakraMenuList zIndex="popover" ref={ref} motionProps={motionProps} {...props} />
    </Portal>
  )
})

export {
  Menu,
  MenuButton,
  MenuItem,
  MenuItemOption,
  MenuGroup,
  MenuOptionGroup,
  MenuDivider,
  MenuCommand,
  Portal,
  type MenuProps,
  type MenuButtonProps,
  type MenuListProps,
  type MenuItemProps,
  type MenuItemOptionProps,
  type MenuGroupProps,
  type MenuOptionGroupProps,
  type MenuDividerProps,
} from '@chakra-ui/react'
