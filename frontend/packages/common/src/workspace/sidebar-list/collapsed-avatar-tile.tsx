import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Avatar, NotificationBadge, Tooltip } from '@blacksmith/ui-kit'

interface CollapsedAvatarTileProps {
  to: string
  name: string
  avatarUrl?: string
  isActive: boolean
  /** True when this teammate's DM has unread messages — renders an
   *  accent dot anchored to the avatar's top-right. */
  hasUnread?: boolean
  unreadLabel?: string
}

/**
 * One avatar tile in a collapsed rail. 40×40 hit area with the
 * avatar centered, tooltipped with the name. Carries the artemis
 * active cues (left bar + ring) so the user can see which row
 * they're on without labels.
 */
export function CollapsedAvatarTile({
  to,
  name,
  avatarUrl,
  isActive,
  hasUnread = false,
  unreadLabel,
}: CollapsedAvatarTileProps) {
  return (
    <Tooltip label={name} placement="right" openDelay={120}>
      <Box
        as={Link}
        to={to}
        aria-current={isActive ? 'page' : undefined}
        display="flex"
        alignItems="center"
        justifyContent="center"
        w="40px"
        h="40px"
        mx="auto"
        borderRadius="full"
        position="relative"
        transition="transform 0.15s ease"
        _hover={{ transform: 'translateY(-1px)' }}
        _focusVisible={{
          outline: 'none',
          boxShadow: 'focus',
        }}
        _before={
          isActive
            ? {
                content: '""',
                position: 'absolute',
                left: '-12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '2px',
                height: '16px',
                bg: 'artemis.400',
                borderRadius: '0 2px 2px 0',
              }
            : undefined
        }
      >
        <Avatar
          src={avatarUrl}
          name={name}
          size="sm"
          bg="slate.700"
          color="slate.100"
          boxShadow={
            isActive
              ? '0 0 0 2px var(--chakra-colors-artemis-400)'
              : 'inset 0 0 0 1px var(--chakra-colors-whiteAlpha-200)'
          }
        />
        {hasUnread && (
          <NotificationBadge
            label={unreadLabel ?? `Unread messages from ${name}`}
            size="lg"
            withHalo
            position="absolute"
            top="2px"
            right="2px"
          />
        )}
      </Box>
    </Tooltip>
  )
}
