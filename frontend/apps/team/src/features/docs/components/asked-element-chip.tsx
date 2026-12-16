import { X } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { AttachmentViewerModal, IconButton, Text, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { noteElementDetail, noteElementLabel } from '@/features/studio/design/utils/note-element'
import { notePictureAttachment } from '@/features/studio/design/utils/note-picture-attachment'
import type { AskedElement } from '../hooks/use-ask-agent-box'

interface Props {
  asked: AskedElement
  onRemove: () => void
}

/** The element a change is asked of, in the box: its picture, which opens large, and its name, with a way to ask about
 *  the whole artifact again. */
export function AskedElementChip({ asked, onRemove }: Props) {
  const viewer = useDisclosure()
  const label = noteElementLabel(asked.element)
  return (
    <HStack spacing="sm" p="xs" pr="2px" borderRadius="lg" bg="surface.subtle" alignSelf="flex-start" maxW="full">
      <Box
        as="button"
        type="button"
        aria-label={`Open the picture of ${label}`}
        onClick={viewer.onOpen}
        borderRadius="sm"
        cursor="zoom-in"
        flexShrink={0}
        _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
      >
        <Box
          as="img"
          src={asked.pictureUrl}
          alt=""
          display="block"
          h="32px"
          maxW="64px"
          objectFit="contain"
          borderRadius="sm"
          bg="white"
        />
      </Box>
      <Tooltip label={noteElementDetail(asked.element)} openDelay={300}>
        <Text fontSize="12px" fontFamily="mono" color="ink.muted" noOfLines={1}>
          {label}
        </Text>
      </Tooltip>
      <IconButton
        aria-label="Ask about the whole artifact"
        icon={<X size={12} aria-hidden />}
        size="xs"
        variant="ghost"
        onClick={onRemove}
      />
      <AttachmentViewerModal
        attachment={viewer.isOpen ? notePictureAttachment(asked.pictureUrl, `${label}.png`) : null}
        onClose={viewer.onClose}
      />
    </HStack>
  )
}
