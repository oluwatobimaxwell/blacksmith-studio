import { Link as RouterLink } from 'react-router-dom'
import { Box, HStack } from '@chakra-ui/react'
import { BrandMark, Text } from '@blacksmith/ui-kit'
import { NotificationsToggle } from '@blacksmith/common/notifications'
import { useCurrentWorkspace } from '@blacksmith/common/hooks'
import { Path, buildPath } from '@/router/paths'
import { WorkspaceAccountSwitcher } from '../account-switcher'

interface WorkspaceTopBarProps {
  notifications: { count: number; isOpen: boolean; toggle: () => void }
}

/** The bar over a workspace page that has no sidebar: Studio's mark and the workspace you are in, leading home; on the
 *  right, the notifications and your account, whose menu holds the workspace's settings and the other workspaces. */
export function WorkspaceTopBar({ notifications }: WorkspaceTopBarProps) {
  const { workspace, workspaceId } = useCurrentWorkspace()
  return (
    <HStack
      as="header"
      justify="space-between"
      h="48px"
      px="lg"
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
    >
      <HStack
        as={RouterLink}
        to={workspaceId ? buildPath(Path.Overview, workspaceId) : '/'}
        spacing="sm"
        minW={0}
        borderRadius="md"
        _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
      >
        <BrandMark boxSize="24px" aria-hidden />
        {workspace && (
          <>
            <Box as="span" color="ink.faint" aria-hidden>
              /
            </Box>
            <Text as="span" fontSize="14px" fontWeight={500} noOfLines={1}>
              {workspace.name}
            </Text>
          </>
        )}
      </HStack>
      {/* The bell round like the avatar, both centred on the bar, with room for its count to stand clear of the avatar. */}
      <HStack spacing="lg">
        <NotificationsToggle
          look="bar"
          count={notifications.count}
          isOpen={notifications.isOpen}
          onToggle={notifications.toggle}
        />
        <WorkspaceAccountSwitcher isInTopBar />
      </HStack>
    </HStack>
  )
}
