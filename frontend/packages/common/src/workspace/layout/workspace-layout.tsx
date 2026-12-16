import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Box, Flex } from '@chakra-ui/react'
import { Menu } from 'lucide-react'
import {
  Drawer,
  DrawerContent,
  DrawerOverlay,
  IconButton,
  NavRail,
  WorkspaceShell,
  useDisclosure,
  useLocalStorage,
} from '@blacksmith/ui-kit'

interface WorkspaceLayoutProps {
  /** Optional top-bar slot for banners (GitHub, reviewing, etc.). */
  topBar?: ReactNode
  /** Brand block rendered at the top of the collapsible inner rail. */
  sidebarBrand: ReactNode
  /** Inner-sidebar content — primary nav, list sections, etc.
   *  Rendered inside `NavRail`; child components can read the
   *  collapsed state via `useNavRailContext`. */
  sidebarContent: ReactNode
  /** Footer inside the sidebar: the account and workspace switcher,
   *  and anything that sits above it. Receives the current collapsed
   *  state so callers can render compact vs. expanded variants. */
  sidebarFooter?: ReactNode | ((isCollapsed: boolean) => ReactNode)
  /** Main content — usually a router `<Outlet />`. */
  children: ReactNode
  /** localStorage key under which the collapsed state persists so
   *  the rail stays where the user left it across reloads. Different
   *  apps must use different keys to avoid cross-app leakage. */
  collapseStorageKey: string
  /** Chakra bg token for the inner sidebar. Defaults to
   *  `surface.sidebar`, which follows the colour mode. */
  sidebarBg?: string
  /** Overlay content rendered outside the main flow (drawers, modal
   *  readers). Forwarded to `WorkspaceShell.extras`. */
  extras?: ReactNode
  /** When set, renders a floating close button in the shell's top-
   *  right — used by "detail view over a list" flows (e.g. the org
   *  app's project detail closes back to the projects list). */
  onClose?: () => void
  closeLabel?: string
}

/**
 * Shared composition for a project workspace: `WorkspaceShell`
 * wrapping an optional banner top bar and one collapsible `NavRail`
 * sidebar whose state persists to localStorage. What you are in sits
 * at its head (a project, the organisation), and the account and
 * workspace switcher at its foot.
 *
 * Mobile: below `md` the shell hides both rails and the nav moves into
 * a left slide-in `Drawer`, opened from a hamburger in the mobile app
 * bar. The drawer auto-closes on navigation.
 *
 * App-specific gating (setup / intro / access-denied redirects) sits
 * *outside* this component — each app wraps this layout with its own
 * guards.
 */
export function WorkspaceLayout({
  topBar,
  sidebarBrand,
  sidebarContent,
  sidebarFooter,
  children,
  collapseStorageKey,
  sidebarBg = 'surface.sidebar',
  extras,
  onClose,
  closeLabel,
}: WorkspaceLayoutProps) {
  const [isCollapsed, setIsCollapsed] = useLocalStorage(collapseStorageKey, false)
  const mobileNav = useDisclosure()
  const { pathname } = useLocation()

  // Close the mobile nav whenever the route changes — tapping a nav
  // link should dismiss the drawer, not leave it covering the page.
  useEffect(() => {
    mobileNav.onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const footer = typeof sidebarFooter === 'function' ? sidebarFooter(isCollapsed) : sidebarFooter

  const mobileHeader = (
    <Flex align="center" gap="xs" px="sm" py="sm" bg={sidebarBg} borderBottom="1px solid" borderColor="border.subtle">
      <IconButton
        aria-label="Open navigation"
        icon={<Menu size={18} aria-hidden />}
        variant="ghost"
        size="sm"
        onClick={mobileNav.onOpen}
      />
      <Box flex={1} minW={0}>
        {sidebarBrand}
      </Box>
    </Flex>
  )

  return (
    <WorkspaceShell
      topBar={topBar}
      mobileHeader={mobileHeader}
      hideRailsOnMobile
      onClose={onClose}
      closeLabel={closeLabel}
      extras={
        <>
          {extras}
          <Drawer isOpen={mobileNav.isOpen} onClose={mobileNav.onClose} placement="left">
            <DrawerOverlay />
            <DrawerContent maxW="308px" bg={sidebarBg}>
              {/* The same sidebar as on desktop, footer and all, so the
               *  account and workspace switcher is reachable here too. */}
              <Flex h="full">
                <NavRail footer={footer} bg={sidebarBg} width="100%" position="static" borderRight="none">
                  {sidebarContent}
                </NavRail>
              </Flex>
            </DrawerContent>
          </Drawer>
        </>
      }
      innerSidebar={
        <NavRail
          brand={sidebarBrand}
          isCollapsed={isCollapsed}
          onToggleCollapsed={() => setIsCollapsed(!isCollapsed)}
          footer={footer}
          bg={sidebarBg}
        >
          {sidebarContent}
        </NavRail>
      }
    >
      {children}
    </WorkspaceShell>
  )
}
