import type { ComponentType, ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { LogOut, Moon, Sun } from 'lucide-react'
import { Avatar } from '../../atoms/avatar'
import { Flex } from '../../atoms/flex'
import { ActionMenu, MenuDivider, MenuItem } from '../../atoms/menu'
import type { ActionMenuItem } from '../../atoms/menu'
import { Tooltip } from '../../atoms/tooltip'
import { useNavRailContext } from '../nav-rail'
import { useLayerStyle } from '../../hooks/use-theme-style'
import { AccountCard } from '../../molecules/account-card'
import { MenuIdentityHeader } from '../../molecules/menu-identity-header'

export interface AccountMenuProps {
  /** Identity rendered in the rail-footer card trigger AND in the
   *  default popup header. */
  displayName: string
  email: string
  initials: string
  /** Their photo; the initials show without one. */
  avatarUrl?: string
  /** Optional one-line label (level, role, etc.) shown in both the
   *  card trigger and the default popup header pill. */
  currentLabel?: string
  /** When the popup header pill should carry a CTA link (e.g.,
   *  "View growth"), supply both an href and the link component (
   *  typically `Link` from react-router-dom). Caller owns routing
   *  semantics so the kit stays router-agnostic. */
  ctaHref?: string
  ctaLabel?: string
  ctaAs?: ComponentType<{ to: string; [key: string]: unknown }>
  /** Optional slot rendered ABOVE the trigger card (e.g., a
   *  notification bell). Omit when the host app has nothing to put
   *  there. */
  notificationBell?: ReactNode
  /** Menu items the host supplies — the body of the popup. */
  items: ActionMenuItem[]
  /** Override the default popup header. Pass `null` to hide it
   *  (useful for submenu views). Defaults to `MenuIdentityHeader`
   *  built from the identity props. */
  listHeader?: ReactNode | null
  /** Built-in footer values — the menu ships with a sign-out item
   *  paired with a theme toggle. Pass `customFooter` to override
   *  the whole footer block. */
  isDark: boolean
  onToggleColorMode: () => void
  onLogout: () => void
  customFooter?: ReactNode
  /** Called when the menu closes — host can reset internal view
   *  state. */
  onClose?: () => void
  /** When provided, forces the collapsed (avatar-only) presentation
   *  regardless of any surrounding `NavRail` context. Use when the
   *  menu sits outside a NavRail (e.g. a narrow always-collapsed
   *  outer rail). */
  isCollapsed?: boolean
}

/**
 * Account menu organism shared between every Blacksmith app. Lives
 * in the bottom of the `NavRail`; collapses to an avatar-only trigger
 * when the rail is collapsed.
 *
 * The host app drives content via `items`, `listHeader`, and the
 * sign-out / theme handlers. Visual chrome (the AccountCard trigger,
 * the MenuIdentityHeader popup header, the standard footer) stays
 * here so apps share the same look.
 */
export function AccountMenu({
  displayName,
  email,
  initials,
  avatarUrl,
  currentLabel,
  ctaHref,
  ctaLabel,
  ctaAs,
  notificationBell,
  items,
  listHeader,
  isDark,
  onToggleColorMode,
  onLogout,
  customFooter,
  onClose,
  isCollapsed: isCollapsedProp,
}: AccountMenuProps) {
  const { isCollapsed: ctxCollapsed } = useNavRailContext()
  const isCollapsed = isCollapsedProp ?? ctxCollapsed
  // Forced collapsed means the always-dark outer rail; inside a
  // `NavRail` the chip follows the sidebar's mode instead.
  const avatarStyle = useLayerStyle(isCollapsedProp === undefined ? 'navAvatar' : 'railAvatar')

  const resolvedListHeader =
    listHeader === undefined ? (
      <MenuIdentityHeader
        displayName={displayName}
        email={email}
        initials={initials}
        avatarUrl={avatarUrl}
        currentLabel={currentLabel}
        ctaHref={ctaHref}
        ctaLabel={ctaLabel}
        ctaAs={ctaAs}
      />
    ) : (
      listHeader
    )

  // Without it the avatar, the name and the four destinations under
  // them read as one loose column — the identity looks like the first
  // item rather than like whose menu this is.
  const headerBlock = resolvedListHeader ? (
    <>
      {resolvedListHeader}
      <MenuDivider />
    </>
  ) : undefined

  // A row like every other row. It used to be a bare 14px icon parked
  // at the right edge of the sign-out row, in `ink.faint`, with its
  // only name in a tooltip — the one control in the menu that looked
  // like a rendering artifact, sharing a line with the one action
  // there is no undo for.
  //
  // `closeOnSelect={false}` because the first thing anybody does after
  // flipping the theme is look at it, and a menu that dismisses itself
  // has to be reopened to change back.
  const defaultFooter = (
    <>
      <MenuDivider />
      <MenuItem
        icon={isDark ? <Sun size={14} /> : <Moon size={14} />}
        closeOnSelect={false}
        onClick={onToggleColorMode}
      >
        {isDark ? 'Light mode' : 'Dark mode'}
      </MenuItem>
      <MenuItem icon={<LogOut size={14} />} color="danger" onClick={onLogout}>
        Sign out
      </MenuItem>
    </>
  )

  const listFooter = customFooter ?? defaultFooter

  if (isCollapsed) {
    return (
      <VStack spacing="xs" align="center">
        {notificationBell}
        <Tooltip
          label={currentLabel ? `${displayName} · ${currentLabel}` : displayName}
          placement="right"
          openDelay={120}
        >
          <Flex w="40px" h="40px" mx="auto" align="center" justify="center">
            <ActionMenu
              placement="top-end"
              onClose={onClose}
              trigger={
                <Flex
                  as="button"
                  type="button"
                  aria-label="Account menu"
                  position="relative"
                  cursor="pointer"
                  align="center"
                  justify="center"
                >
                  <Avatar
                    size="sm"
                    name={displayName}
                    getInitials={() => initials}
                    src={avatarUrl || undefined}
                    sx={avatarStyle}
                  />
                </Flex>
              }
              items={items}
              listHeader={headerBlock}
              listFooter={listFooter}
            />
          </Flex>
        </Tooltip>
      </VStack>
    )
  }

  return (
    <VStack spacing="xs" align="stretch" w="full">
      {notificationBell}
      <ActionMenu
        placement="top-end"
        onClose={onClose}
        trigger={
          <Flex
            as="button"
            type="button"
            aria-label="Account menu"
            cursor="pointer"
            p={0}
            borderRadius="md"
            _focusVisible={{
              outline: 'none',
              boxShadow: 'focus',
            }}
          >
            <AccountCard
              displayName={displayName}
              email={email}
              initials={initials}
              avatarUrl={avatarUrl}
              currentLabel={currentLabel}
            />
          </Flex>
        }
        items={items}
        listHeader={headerBlock}
        listFooter={listFooter}
      />
    </VStack>
  )
}
