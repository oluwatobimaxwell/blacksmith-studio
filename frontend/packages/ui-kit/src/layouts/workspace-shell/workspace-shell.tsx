import { Box, Flex, type FlexProps } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'
import { Tooltip } from '../../atoms/tooltip'
import { BannerStack } from '../../molecules/banner'

export interface WorkspaceShellProps extends Omit<FlexProps, 'children'> {
  /** Narrow always-collapsed rail outside the card — e.g. org switcher.
   *  Sits on the dark frame, fixed at 64px wide. */
  outerRail?: ReactNode
  /** Sidebar rendered inside the rounded card, flush against the left
   *  edge — e.g. project navigation. */
  innerSidebar?: ReactNode
  /** Main content rendered to the right of the inner sidebar. */
  children?: ReactNode
  /** Full-width strip rendered above the card, inside the frame's right
   *  column. Use for app-wide notices that should follow the card's
   *  horizontal inset (e.g. "reconnect your GitHub"). Its banners are
   *  stacked: one shows as itself, several fold into one summary. */
  topBar?: ReactNode
  /** Mobile-only app bar rendered at the top of the content column
   *  (shown below `md`, hidden from `md` up). This is where the nav
   *  trigger (hamburger) lives when the rails are hidden on mobile. */
  mobileHeader?: ReactNode
  /** Hide both rails below `md` (they reappear from `md` up). Set this
   *  only when the consumer offers another way to reach the rails on
   *  mobile — e.g. a drawer — otherwise the nav becomes unreachable.
   *  Defaults to `false` (rails stay visible, e.g. a thin switcher on
   *  a nav-less dashboard). */
  hideRailsOnMobile?: boolean
  /** Sibling nodes rendered after the card. Use for portaled-but-mounted
   *  overlays (drawers, modal readers). Predictable z-index order. */
  extras?: ReactNode
  /** When provided, renders an `×` icon button in the top-right of the
   *  content area. Omit to hide the close affordance entirely. */
  onClose?: () => void
  /** Aria + tooltip label for the close button. */
  closeLabel?: string
  /** Dark frame backdrop behind the card. */
  frameBg?: string
  /** Card surface inside the frame. */
  cardBg?: string
}

/**
 * Inset "workspace-in-a-window" layout. A dark outer frame holds an
 * optional 64px rail on the left; the rest of the frame is a rounded
 * card that pairs an inner sidebar with a scrollable main area. Used
 * by long-lived workspaces where users want broader scope (the rail)
 * always visible while drilling into one workspace (the card).
 *
 * Responsive: below `md` the card goes full-bleed (no frame padding or
 * radius). Set `hideRailsOnMobile` to fold the rails away on mobile —
 * but only alongside another way to reach them (`mobileHeader` + a
 * drawer); otherwise leave it off so a thin rail stays visible.
 */
export function WorkspaceShell({
  outerRail,
  innerSidebar,
  children,
  topBar,
  mobileHeader,
  hideRailsOnMobile = false,
  extras,
  onClose,
  closeLabel = 'Close',
  frameBg = 'surface.rail',
  cardBg = 'surface.canvas',
  ...rest
}: WorkspaceShellProps) {
  // A `display: contents` wrapper is layout-transparent, so when we're
  // not hiding on mobile it behaves as if the rail were a direct child.
  const railDisplay: FlexProps['display'] = hideRailsOnMobile ? { base: 'none', md: 'contents' } : 'contents'
  return (
    <Flex w="100vw" h="screen" overflow="hidden" bg={frameBg} {...rest}>
      {outerRail && <Box display={railDisplay}>{outerRail}</Box>}
      <Flex flex={1} minW={0} direction="column">
        <Flex
          w="full"
          flex={1}
          minH={0}
          bg={cardBg}
          bgImage="var(--chakra-colors-surface-wash, none)"
          overflow="hidden"
          border="1px solid"
          borderColor={cardBg}
          boxShadow={{ base: 'none', md: 'sm' }}
        >
          {innerSidebar && <Box display={railDisplay}>{innerSidebar}</Box>}
          <Flex flex={1} minW={0} direction="column" position="relative">
            {onClose && (
              <Tooltip label={closeLabel} placement="left" openDelay={200}>
                <Box position="absolute" top="md" right="md" zIndex={2}>
                  <IconButton
                    aria-label={closeLabel}
                    icon={<X size={16} aria-hidden />}
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                  />
                </Box>
              </Tooltip>
            )}
            {mobileHeader && (
              <Box display={{ base: 'block', md: 'none' }} flexShrink={0}>
                {mobileHeader}
              </Box>
            )}
            {topBar && (
              <Box flexShrink={0}>
                <BannerStack>{topBar}</BannerStack>
              </Box>
            )}
            <Box flex={1} minH={0} overflowY="auto">
              {children}
            </Box>
          </Flex>
        </Flex>
      </Flex>
      {extras}
    </Flex>
  )
}
