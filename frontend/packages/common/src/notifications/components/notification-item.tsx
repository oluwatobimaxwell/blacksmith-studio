import { useState } from 'react'
import { Box } from '@chakra-ui/react'
import type { NotificationReceipt } from '@blacksmith/api'
import { Flex, IconButton, IconTile, Text, Tooltip } from '@blacksmith/ui-kit'
import { Mail, MailOpen } from 'lucide-react'
import { formatRelativeTime } from '../../utils/format-relative-time'
import { resolveTarget } from '../resolve-target'
import { notificationKind } from '../utils'
import { NotificationOpener } from './notification-opener'

interface Props {
  receipt: NotificationReceipt
  /** Sets it read or unread. Opening one reads it. */
  onSetRead: (receipt: NotificationReceipt, read: boolean) => void
}

/**
 * One notification: what it is about as a tile, its title and a line or two of what it says, and when. The row opens
 * what it is about, reading it; one about nothing in particular opens out to all it says instead. Unread, it is tinted
 * with a dot, and it can be set read or unread from its edge without opening it.
 */
export function NotificationItem({ receipt, onSetRead }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const isUnread = !receipt.is_read
  const target = receipt.action_url ? resolveTarget(receipt.action_url) : null
  const kind = notificationKind(receipt.event_kind)
  const open = () => {
    if (isUnread) onSetRead(receipt, true)
    if (!target) setIsOpen(!isOpen)
  }
  const toggleLabel = isUnread ? 'Mark as read' : 'Mark as unread'

  return (
    <Flex
      role="group"
      align="flex-start"
      gap="xs"
      borderRadius="md"
      bg={isUnread ? 'surface.subtle' : 'transparent'}
      transition="background 0.12s ease"
      _hover={{ bg: 'surface.hover' }}
    >
      <NotificationOpener target={target} isOpen={isOpen} onOpen={open}>
        <IconTile icon={kind.icon} color={kind.color} size="sm" />
        <Flex direction="column" gap="2px" flex={1} minW={0}>
          <Text
            fontSize="13.5px"
            fontWeight={isUnread ? 600 : 500}
            color="ink"
            lineHeight="1.35"
            noOfLines={isOpen ? undefined : 2}
          >
            {receipt.title}
          </Text>
          {receipt.body && (
            <Text
              fontSize="12.5px"
              color="ink.muted"
              lineHeight="1.45"
              noOfLines={isOpen ? undefined : 2}
              whiteSpace={isOpen ? 'pre-wrap' : undefined}
            >
              {receipt.body}
            </Text>
          )}
          <Text fontSize="11.5px" color="ink.faint" mt="2px">
            {formatRelativeTime(receipt.created_at)}
          </Text>
        </Flex>
      </NotificationOpener>
      <Flex direction="column" align="center" gap="xs" pt="sm" pr="xs" flexShrink={0}>
        <Box aria-hidden w="8px" h="8px" mt="4px" borderRadius="full" bg={isUnread ? 'accent' : 'transparent'} />
        <Tooltip label={toggleLabel} placement="left" openDelay={300}>
          <IconButton
            aria-label={toggleLabel}
            size="xs"
            variant="ghost"
            color="ink.faint"
            _hover={{ color: 'ink' }}
            opacity={{ base: 1, md: 0 }}
            _groupHover={{ opacity: 1 }}
            _focusVisible={{ opacity: 1 }}
            icon={isUnread ? <MailOpen size={13} aria-hidden /> : <Mail size={13} aria-hidden />}
            onClick={() => onSetRead(receipt, isUnread)}
          />
        </Tooltip>
      </Flex>
    </Flex>
  )
}
