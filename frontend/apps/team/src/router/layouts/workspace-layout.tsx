import { useMyPhoto } from '@blacksmith/common/hooks'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { useColorMode } from '@chakra-ui/react'
import { ActionMenu, Avatar, Flex, IconButton, BrandMark } from '@blacksmith/ui-kit'
import { DashboardWorkspaceSwitcher } from '@/pages/projects/components/dashboard-workspace-switcher'
import { useAccountMenuItems } from './project-layout/account-menu/use-account-menu-items'
import { LogOut, Moon, Sun } from 'lucide-react'
import { useAuth } from '@blacksmith/auth'
import { NotificationsDrawer, NotificationsToggle, useNotificationsDrawer } from '@blacksmith/common/notifications'
import { SignOutDialog, useSignOut } from '@blacksmith/common/sign-out'
import { getInitials } from '@/shared/utils'

export function WorkspaceLayout() {
  const { user } = useAuth()
  const notifications = useNotificationsDrawer()
  const { colorMode, toggleColorMode } = useColorMode()
  const isDark = colorMode === 'dark'
  const accountItems = useAccountMenuItems()

  const signOut = useSignOut()

  const photo = useMyPhoto()
  const initials = getInitials(user?.displayName, user?.email)
  const displayName = user?.displayName || user?.email || 'You'

  return (
    <Flex direction="column" minH="screen" position="relative">
      <Flex
        as="header"
        justify="space-between"
        align="center"
        px="lg"
        py="sm"
        borderBottom="1px solid"
        borderColor="border.subtle"
      >
        <Flex align="center" gap="md">
          <BrandMark size="md" />
          <DashboardWorkspaceSwitcher />
        </Flex>
        <Flex align="center" gap="md">
          <NotificationsToggle
            count={notifications.count}
            isOpen={notifications.isOpen}
            onToggle={notifications.toggle}
          />
          <ActionMenu
            placement="bottom-end"
            trigger={
              <IconButton
                aria-label="Account menu"
                variant="ghost"
                size="xs"
                icon={<Avatar size="sm" name={displayName} getInitials={() => initials} src={photo} />}
                borderRadius="full"
              />
            }
            items={[
              // Shared with the project shell's account menu, so an entry
              // is authored once rather than in both layouts.
              ...accountItems,
              {
                icon: isDark ? <Sun size={14} /> : <Moon size={14} />,
                label: isDark ? 'Light mode' : 'Dark mode',
                onClick: toggleColorMode,
                closeOnSelect: false,
              },
              { divider: true },
              {
                icon: <LogOut size={14} />,
                label: 'Sign out',
                onClick: signOut.ask,
                isDanger: true,
              },
            ]}
          />
        </Flex>
      </Flex>

      <Flex as="main" flex={1} direction="column" px="xl" py="xxl">
        <RouteOutlet />
      </Flex>
      <SignOutDialog {...signOut.dialog} />
      <NotificationsDrawer isOpen={notifications.isOpen} onClose={notifications.close} />
    </Flex>
  )
}
