import { Box, Center } from '@chakra-ui/react'
import { FileText } from 'lucide-react'
import { Text } from '../../../atoms/text'
import { attachmentSrc, getAttachmentKind } from './utils'
import type { ConversationAttachment } from '../types'

/** The side of a thumbnail in an `AttachmentRow`. */
const ROW_THUMB_SIZE = 72

interface RowThumbProps {
  attachment: ConversationAttachment
  /** How many more files the row holds than it shows, drawn over this one: "+2". */
  more?: number
  onOpen: () => void
}

/** One file in an `AttachmentRow`: a square crop of a picture, or a file mark for anything else. */
export function RowThumb({ attachment, more = 0, onOpen }: RowThumbProps) {
  const isImage = getAttachmentKind(attachment) === 'image'
  return (
    <Box
      as="button"
      type="button"
      onClick={onOpen}
      position="relative"
      flexShrink={0}
      w={`${ROW_THUMB_SIZE}px`}
      h={`${ROW_THUMB_SIZE}px`}
      p={0}
      borderRadius="md"
      border="1px solid"
      borderColor="border.subtle"
      overflow="hidden"
      bg="surface.canvas"
      cursor="pointer"
      transition="transform 0.12s ease, filter 0.12s ease"
      _hover={{ transform: 'translateY(-1px)', filter: 'brightness(0.97)' }}
      _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
      aria-label={more ? `View ${more} more` : `View ${attachment.name}`}
    >
      {isImage ? (
        <Box
          as="img"
          src={attachmentSrc(attachment)}
          alt=""
          w="full"
          h="full"
          objectFit="cover"
          objectPosition="left top"
        />
      ) : (
        <Center h="full" color="ink.faint">
          <FileText size={20} aria-hidden />
        </Center>
      )}
      {more > 0 && (
        <Center position="absolute" inset={0} bg="rgba(0, 0, 0, 0.55)">
          <Text as="span" fontSize="15px" fontWeight="semibold" color="white">
            +{more}
          </Text>
        </Center>
      )}
    </Box>
  )
}
