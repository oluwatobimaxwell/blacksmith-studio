import { Box } from '@chakra-ui/react'
import { AttachmentViewerModal, useDisclosure } from '@blacksmith/ui-kit'
import { notePictureAttachment } from '../../utils/note-picture-attachment'

/** A note's screenshot at the width of the note, opening whole in the same viewer as the chat's pictures. */
export function NotePictureLarge({ url }: { url: string }) {
  const viewer = useDisclosure()
  return (
    <>
      <Box
        as="button"
        type="button"
        aria-label="View the screenshot"
        display="block"
        w="full"
        overflow="hidden"
        borderRadius="md"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="surface.subtle"
        cursor="zoom-in"
        transition="border-color 120ms ease"
        _hover={{ borderColor: 'border' }}
        _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
        onClick={viewer.onOpen}
      >
        <Box as="img" src={url} alt="" draggable={false} w="full" maxH="56vh" objectFit="contain" />
      </Box>
      <AttachmentViewerModal attachment={viewer.isOpen ? notePictureAttachment(url) : null} onClose={viewer.onClose} />
    </>
  )
}
