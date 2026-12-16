import { SquareMousePointer, X } from 'lucide-react'
import type { PickedElement } from '@blacksmith/snip-agent/protocol'
import { Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { noteElementDetail, noteElementLabel } from '../../utils/note-element'

interface Props {
  element: PickedElement
  /** Takes it off the note being written. Left out on a note already kept. */
  onRemove?: () => void
}

/** The element a note was picked from, small: its component or selector, the rest on hover. */
export function NoteElementChip({ element, onRemove }: Props) {
  return (
    <Tooltip label={noteElementDetail(element)} openDelay={300}>
      <Flex
        align="center"
        gap="4px"
        maxW="220px"
        h="20px"
        pl="6px"
        pr={onRemove ? '2px' : '6px'}
        borderRadius="sm"
        bg="surface.subtle"
        color="ink.muted"
        flexShrink={0}
      >
        <SquareMousePointer size={11} aria-hidden />
        <Text as="span" fontFamily="mono" fontSize="11px" color="inherit" isTruncated>
          {noteElementLabel(element)}
        </Text>
        {onRemove && (
          <IconButton
            aria-label="Take the element off the note"
            icon={<X size={11} aria-hidden />}
            size="xs"
            variant="ghost"
            minW="16px"
            h="16px"
            onClick={onRemove}
          />
        )}
      </Flex>
    </Tooltip>
  )
}
