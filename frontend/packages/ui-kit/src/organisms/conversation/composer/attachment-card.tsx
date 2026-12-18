import { Box, Flex } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Text } from '../../../atoms/text'
import { Tooltip } from '../../../atoms/tooltip'
import { AttachmentRemove } from './attachment-remove'

export interface AttachmentCardProps {
  /** The kind tile on the left: an `IconTile` or `FileTypeIcon`. */
  mark: ReactNode
  title: ReactNode
  /** Under the title, quieter: its kind, size, lines or where it is. */
  meta?: ReactNode
  /** Said in full on hover. */
  tooltip?: string
  /** Opens what it stands for; without it the card is plain. */
  onOpen?: () => void
  openLabel?: string
  /** Takes it off the message; left out where it cannot be. */
  onRemove?: () => void
  removeLabel?: string
}

export const ATTACHMENT_CARD_PX = 64

/** Something going with a message, as a card: a kind tile, a title, a quiet line under it, pressed to open it, and a
 *  cross on its corner to take it off. Files, tickets, code and notes all look the same in the composer. */
export function AttachmentCard({
  mark,
  title,
  meta,
  tooltip,
  onOpen,
  openLabel,
  onRemove,
  removeLabel = 'Remove',
}: AttachmentCardProps) {
  return (
    <Box position="relative" role="group">
      <Tooltip label={tooltip} isDisabled={!tooltip} openDelay={400} placement="top">
        <Flex
          {...(onOpen
            ? { as: 'button' as const, type: 'button' as const, onClick: onOpen, 'aria-label': openLabel }
            : {})}
          align="center"
          gap="sm"
          h={`${ATTACHMENT_CARD_PX}px`}
          pl="10px"
          pr="14px"
          maxW="260px"
          bg="surface.canvas"
          border="1px solid"
          borderColor="border.subtle"
          borderRadius="lg"
          textAlign="left"
          cursor={onOpen ? 'pointer' : undefined}
          transition="border-color 0.12s ease"
          _hover={onOpen ? { borderColor: 'border' } : undefined}
          _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
        >
          {mark}
          <Flex direction="column" gap="2px" minW={0}>
            <Text as="span" fontSize="13px" fontWeight={500} color="ink" noOfLines={1}>
              {title}
            </Text>
            {meta && (
              <Text as="span" fontSize="11px" color="ink.faint" noOfLines={1}>
                {meta}
              </Text>
            )}
          </Flex>
        </Flex>
      </Tooltip>
      {onRemove && <AttachmentRemove label={removeLabel} onRemove={onRemove} />}
    </Box>
  )
}
