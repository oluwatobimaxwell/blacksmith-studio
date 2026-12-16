import { Pin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Flex, NotificationBadge, Text } from '@blacksmith/ui-kit'

interface ChannelRailItemProps {
  to: string
  title: string
  status?: string
  isActive?: boolean
  /** Renders a small pin glyph on the right when true. */
  isPinned?: boolean
  /** True when this channel has messages newer than the caller's
   *  `last_read_at`. Drives the unread dot — pin / status / dot
   *  compete for the right-hand slot; unread wins because attention
   *  is the primary signal. */
  hasUnread?: boolean
}

/**
 * A `#channel`-style sidebar entry — hash prefix, one-line title, and
 * a right-hand slot that takes unread → pin → status in priority order.
 */
export function ChannelRailItem({
  to,
  title,
  status,
  isActive = false,
  isPinned = false,
  hasUnread = false,
}: ChannelRailItemProps) {
  return (
    <Flex
      as={Link}
      to={to}
      aria-current={isActive ? 'page' : undefined}
      align="center"
      gap="sm"
      px="10px"
      py="6px"
      borderRadius="md"
      textDecoration="none"
      position="relative"
      color={isActive ? 'ink' : 'ink.subtle'}
      bg={isActive ? 'surface.subtle' : 'transparent'}
      transition="background 0.18s ease, color 0.18s ease"
      _hover={isActive ? undefined : { bg: 'surface.subtle', color: 'ink', textDecoration: 'none' }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'accent',
        outlineOffset: '2px',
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
              bg: 'accent',
              borderRadius: '0 2px 2px 0',
            }
          : undefined
      }
    >
      <Text as="span" fontSize="11px" color="ink.faint" flexShrink={0} fontWeight="medium">
        #
      </Text>
      <Text
        as="span"
        fontSize="12.5px"
        fontWeight={hasUnread ? 'semibold' : isActive ? 'semibold' : 'medium'}
        color={hasUnread && !isActive ? 'ink' : 'inherit'}
        flex={1}
        minW={0}
        noOfLines={1}
        letterSpacing="-0.005em"
      >
        {title}
      </Text>
      {hasUnread && <NotificationBadge label="Unread messages" />}
      {isPinned && !hasUnread && (
        <Pin
          size={10}
          strokeWidth={2.5}
          style={{
            color: 'var(--chakra-colors-ink-faint)',
            flexShrink: 0,
            transform: 'rotate(45deg)',
          }}
          aria-label="Pinned"
        />
      )}
      {status && !isPinned && !hasUnread && (
        <Text as="span" variant="mono" fontSize="10px" color="ink.faint" flexShrink={0}>
          {status}
        </Text>
      )}
    </Flex>
  )
}
