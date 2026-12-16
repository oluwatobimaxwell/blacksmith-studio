import { Box, VStack, type BoxProps } from '@chakra-ui/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { createContext, useContext, type ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'

interface NavRailContextValue {
  isCollapsed: boolean
}

const NavRailContext = createContext<NavRailContextValue>({
  isCollapsed: false,
})

/**
 * Children of `NavRail` can read the current collapse state and
 * adapt their rendering (icons-only when collapsed, full labels when
 * expanded). Used by the project layout's section components.
 */
export function useNavRailContext(): NavRailContextValue {
  return useContext(NavRailContext)
}

export interface NavRailProps extends Omit<BoxProps, 'children'> {
  brand?: ReactNode
  footer?: ReactNode
  children: ReactNode
  /** Width when expanded. Defaults to 248px. */
  width?: BoxProps['width']
  /** Width when collapsed. Defaults to 64px — wide enough for the
   * NavItem icon + a small border. */
  collapsedWidth?: BoxProps['width']
  /** Drives the icon-only collapsed state. The component animates
   * the width transition; children read `useNavRailContext()` to
   * adapt their own rendering. */
  isCollapsed?: boolean
  /** When provided, renders a built-in collapse toggle pinned to the
   * rail's right edge. Omit to manage the toggle elsewhere. */
  onToggleCollapsed?: () => void
}

/**
 * Vertical app navigation. The chrome is laid out as a fixed-height
 * flex column so the brand and footer slots stay anchored while the
 * middle nav region scrolls independently — long channel/team lists
 * never push the account menu out of view.
 *
 * Surfaces are mode-aware (light + dark). Use `bg` to override the
 * default `surface.paper` when the host wants the rail to share the
 * inset card's canvas tone.
 *
 * Provides a context so descendants can render icon-only when
 * `isCollapsed` is true (no need to drill the flag through every
 * section component).
 */
export function NavRail({
  brand,
  footer,
  children,
  width = '248px',
  collapsedWidth = '64px',
  isCollapsed = false,
  onToggleCollapsed,
  ...rest
}: NavRailProps) {
  const resolvedWidth = isCollapsed ? collapsedWidth : width
  return (
    <NavRailContext.Provider value={{ isCollapsed }}>
      <Box
        as="aside"
        position="sticky"
        top={0}
        h="full"
        maxH="screen"
        w={resolvedWidth}
        bg="surface.paper"
        color="ink.subtle"
        borderRight="1px solid"
        borderColor="border.subtle"
        display="flex"
        flexDirection="column"
        flexShrink={0}
        zIndex="docked"
        transition="width 0.18s cubic-bezier(0.16, 1, 0.3, 1)"
        {...rest}
      >
        {onToggleCollapsed && (
          <IconButton
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            icon={isCollapsed ? <ChevronRight size={12} aria-hidden /> : <ChevronLeft size={12} aria-hidden />}
            onClick={onToggleCollapsed}
            size="xs"
            variant="ghost"
            position="absolute"
            top="22px"
            right="-12px"
            w="24px"
            h="24px"
            minW="24px"
            borderRadius="full"
            bg="surface.paper"
            border="1px solid"
            borderColor="border.subtle"
            color="ink.muted"
            boxShadow="sm"
            _hover={{ color: 'ink', bg: 'surface.subtle' }}
            zIndex="docked"
          />
        )}

        {brand && (
          <Box position="relative" flexShrink={0} px={isCollapsed ? '12px' : '18px'} pt="18px" pb="16px">
            {brand}
          </Box>
        )}

        <VStack
          as="nav"
          position="relative"
          align="stretch"
          spacing="1px"
          p="12px"
          flex={1}
          minH={0}
          overflowY="auto"
          overflowX="hidden"
        >
          {children}
        </VStack>

        {footer && (
          <Box position="relative" flexShrink={0} px={isCollapsed ? '12px' : '18px'} py="14px">
            {footer}
          </Box>
        )}
      </Box>
    </NavRailContext.Provider>
  )
}
