import { Box, HStack } from '@chakra-ui/react'
import { ArrowUp, Mic, Plus, X } from 'lucide-react'
import { type ReactElement, type ReactNode } from 'react'
import { IconButton } from '../../../atoms/icon-button'
import { Menu, MenuButton, MenuItem, MenuList } from '../../../atoms/menu'
import type { ComposerAttach, ComposerAttachmentOption } from './types'

interface ComposerTrayProps {
  allowAttachments: boolean | string
  attachmentOptions?: ComposerAttachmentOption[]
  renderAttach?: (attach: ComposerAttach) => ReactNode
  attachDisabled: boolean
  openPicker: (accept?: string) => void

  leftTray?: ReactNode
  rightTray?: ReactNode
  /** The box itself, in the one-row layout, where the left tray would go. */
  field?: ReactNode

  onVoiceInput?: () => void
  isRecording: boolean
  isSending: boolean
  disabled: boolean

  onStop?: () => void
  canSend: boolean
  onSend: () => void
  sendLabel?: string
}

/**
 * Bottom action row inside the composer card — attach trigger,
 * left/right tray slots, optional mic, and the send/stop button. With
 * `field`, the whole card in one row: the box takes the left tray's place.
 *
 * `+` opens the file picker directly when `attachmentOptions` is
 * absent, otherwise it opens a menu of those options and applies
 * each option's `accept` filter before the picker. `renderAttach` draws
 * the caller's own `+` there instead.
 */
export function ComposerTray({
  allowAttachments,
  attachmentOptions,
  renderAttach,
  attachDisabled,
  openPicker,
  leftTray,
  rightTray,
  field,
  onVoiceInput,
  isRecording,
  isSending,
  disabled,
  onStop,
  canSend,
  onSend,
  sendLabel = 'Send message',
}: ComposerTrayProps) {
  const hasMenu = !!attachmentOptions && attachmentOptions.length > 0

  return (
    <HStack
      align={field ? 'flex-end' : 'center'}
      gap="sm"
      px={field ? '10px' : '12px'}
      pb={field ? '10px' : '12px'}
      pt={field ? '10px' : '2px'}
    >
      {renderAttach?.({ open: openPicker, isDisabled: attachDisabled || !allowAttachments })}
      {!renderAttach &&
        allowAttachments &&
        (hasMenu ? (
          <Menu placement="top-start">
            <MenuButton
              as={IconButton}
              aria-label="Add attachment"
              icon={<Plus size={16} />}
              variant="subtle"
              size="sm"
              isDisabled={attachDisabled}
              borderRadius="lg"
            />
            <MenuList>
              {attachmentOptions!.map((opt) => (
                <MenuItem
                  key={opt.id}
                  icon={opt.icon as ReactElement | undefined}
                  onClick={() => openPicker(opt.accept)}
                >
                  {opt.label}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>
        ) : (
          <IconButton
            aria-label="Add attachment"
            icon={<Plus size={16} />}
            variant="subtle"
            size="sm"
            isDisabled={attachDisabled}
            borderRadius="lg"
            onClick={() => openPicker()}
          />
        ))}

      {/* Takes what room is left and gives it up first: the send side never leaves the card. */}
      <Box flex={1} minW={0}>
        {field ?? leftTray}
      </Box>

      {rightTray && <Box flexShrink={0}>{rightTray}</Box>}

      {onVoiceInput && (
        <IconButton
          aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
          icon={<Mic size={15} />}
          variant={isRecording ? 'primary' : 'subtle'}
          size="sm"
          borderRadius="lg"
          isDisabled={disabled || isSending}
          onClick={onVoiceInput}
        />
      )}

      {isSending && onStop ? (
        <IconButton
          aria-label="Stop generating"
          icon={<X size={16} />}
          variant="danger"
          size="sm"
          borderRadius="lg"
          onClick={onStop}
        />
      ) : (
        <IconButton
          aria-label={sendLabel}
          icon={<ArrowUp size={16} strokeWidth={2.5} />}
          variant={canSend ? 'primary' : 'subtle'}
          size="sm"
          borderRadius="lg"
          isDisabled={!canSend}
          isLoading={isSending}
          onClick={onSend}
        />
      )}
    </HStack>
  )
}
