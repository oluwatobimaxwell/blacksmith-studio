import { useState, type ReactNode } from 'react'
import { Building2, ChevronRight, LogOut } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import {
  Flex,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Portal,
  Text,
  useLayerStyle,
  useNavRailContext,
} from '@blacksmith/ui-kit'
import { AccountIdentity } from './components/account-identity'
import { AccountRow } from './components/account-row'
import { AccountAvatarTrigger } from './components/account-avatar-trigger'
import { AccountSwitcherTrigger } from './components/account-switcher-trigger'
import { WorkspaceList } from './components/workspace-list'
import type { AccountLinkGroup, AccountWorkspace, ColorModeChoice } from './types'
import { switcherLayout } from './utils/switcher-layout'

export interface AccountSwitcherProps {
  email: string
  /** The account's display name and photo, when it has them. */
  name?: string
  photoUrl?: string
  workspace: AccountWorkspace | undefined
  workspaces: AccountWorkspace[]
  onSelectWorkspace: (id: string) => void
  onCreateWorkspace?: () => void
  /** The popup's rows, a hairline between each group. */
  links: AccountLinkGroup[]
  onColorModeChange: (mode: ColorModeChoice) => void
  onLogout: () => void
  /** A mark beside a workspace, e.g. a dot when something there needs
   *  a manager. Shown on the trigger for the current one too. */
  renderWorkspaceBadge?: (workspaceId: string) => ReactNode
  /** Forces the avatar-only trigger; otherwise follows the `NavRail`. */
  isCollapsed?: boolean
  /** In a top bar's right corner: your picture as the trigger, the popup opening down, the workspaces to its left. */
  isInTopBar?: boolean
}

/**
 * The account and the workspace, in one place at the foot of the
 * sidebar. The trigger names the workspace you are in, and the popup
 * opens on it: every other one a hover away, then where to go for
 * settings and help. Who you are signed in as, with the light/dark
 * toggle, sits at the foot beside signing out.
 *
 * The workspaces used to be a rail of their own down the left of every
 * page: a column of initials for a choice most people make once a
 * week. Here it is one row, and the page gets the width back.
 */
export function AccountSwitcher({
  email,
  name,
  photoUrl,
  workspace,
  workspaces,
  onSelectWorkspace,
  onCreateWorkspace,
  links,
  onColorModeChange,
  onLogout,
  renderWorkspaceBadge,
  isCollapsed: isCollapsedProp,
  isInTopBar = false,
}: AccountSwitcherProps) {
  const { isCollapsed: railCollapsed } = useNavRailContext()
  const isCollapsed = isCollapsedProp ?? railCollapsed
  const layout = switcherLayout({ isCollapsed, isInTopBar })
  const [isListOpen, setIsListOpen] = useState(false)
  const panel = useLayerStyle('menuPanel')
  // The workspace list stays open until the pointer settles on another
  // part of the menu, the way a submenu does, rather than closing when
  // it leaves the row: the list sits a gap away to the right, and
  // crossing that gap would otherwise shut it.
  const closeList = () => setIsListOpen(false)

  return (
    <Popover placement={layout.placement} isLazy onClose={() => setIsListOpen(false)}>
      {({ onClose }) => {
        const run = (action: () => void) => () => {
          onClose()
          action()
        }
        return (
          <>
            <PopoverTrigger>
              {isInTopBar ? (
                <AccountAvatarTrigger
                  email={email}
                  name={name}
                  photoUrl={photoUrl}
                  badge={workspace ? renderWorkspaceBadge?.(workspace.id) : undefined}
                />
              ) : (
                <AccountSwitcherTrigger
                  workspace={workspace}
                  isCollapsed={isCollapsed}
                  badge={workspace ? renderWorkspaceBadge?.(workspace.id) : undefined}
                />
              )}
            </PopoverTrigger>
            {/* Out of the sidebar, which clips what overflows it, so the workspace list beside the popup shows whole. */}
            <Portal>
              <PopoverContent w="264px" sx={panel} overflow="visible" aria-label="Account">
                <Box m="6px" mb="sm" bg="surface.subtle" borderRadius="lg" pb="4px">
                  <Box onMouseEnter={closeList} pt="xs">
                    <AccountIdentity
                      email={email}
                      name={name}
                      photoUrl={photoUrl}
                      onColorModeChange={onColorModeChange}
                    />
                  </Box>
                  <Box position="relative" onMouseEnter={() => setIsListOpen(true)}>
                    <AccountRow
                      icon={<Building2 size={15} aria-hidden />}
                      label={workspace?.name ?? 'Workspace'}
                      trailing={
                        <Box
                          color="ink.faint"
                          display="flex"
                          transform={{ base: isListOpen ? 'rotate(90deg)' : undefined, md: 'none' }}
                        >
                          <ChevronRight size={14} aria-hidden />
                        </Box>
                      }
                      aria-haspopup
                      aria-expanded={isListOpen}
                      // Opens, never toggles: a click arrives after the hover
                      // that already opened it, and would shut it again.
                      onClick={() => setIsListOpen(true)}
                    />
                    {isListOpen && (
                      <Box
                        position={{ base: 'static', md: 'absolute' }}
                        top={0}
                        {...layout.listSide}
                        w={{ base: 'full', md: '264px' }}
                        bg={{ md: 'surface.paper' }}
                        borderRadius={{ md: '18px' }}
                        boxShadow={{ md: 'float' }}
                        zIndex={1}
                      >
                        <WorkspaceList
                          workspaces={workspaces}
                          currentId={workspace?.id}
                          onSelect={(id) => {
                            onClose()
                            onSelectWorkspace(id)
                          }}
                          onCreate={onCreateWorkspace ? run(onCreateWorkspace) : undefined}
                          renderBadge={renderWorkspaceBadge}
                        />
                      </Box>
                    )}
                  </Box>
                </Box>
                <Box onMouseEnter={closeList} pb="4px">
                  {links
                    .filter((group) => group.links.length > 0)
                    .map((group) => (
                      <Flex key={group.key} direction="column" pb="sm">
                        {group.title && (
                          <Text variant="eyebrow" color="ink.muted" mx="6px" px="sm" pt="4px" pb="4px">
                            {group.title}
                          </Text>
                        )}
                        {group.links.map((link) => (
                          <AccountRow
                            key={link.key}
                            icon={link.icon}
                            label={link.label}
                            isCurrent={link.isCurrent}
                            trailing={link.badge}
                            onClick={run(link.onClick)}
                          />
                        ))}
                      </Flex>
                    ))}

                  <Flex direction="column">
                    <AccountRow icon={<LogOut size={15} />} label="Sign out" tone="danger" onClick={run(onLogout)} />
                  </Flex>
                </Box>
              </PopoverContent>
            </Portal>
          </>
        )
      }}
    </Popover>
  )
}
