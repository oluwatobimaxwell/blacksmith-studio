import { Modal, ModalBody, ModalContent, ModalOverlay } from '../../../atoms/modal'
import { getAttachmentKind } from './utils'
import { ImageLightbox } from './image-lightbox'
import { ViewerBody } from './viewer-renderers'
import { ViewerHeader } from './viewer-header'
import type { ConversationAttachment } from '../types'

interface AttachmentViewerModalProps {
  attachment: ConversationAttachment | null
  onClose: () => void
}

/**
 * Fullscreen overlay that renders one attachment in place. A picture
 * opens on its own, over the page (`ImageLightbox`); any other file
 * gets the right renderer for its kind via `ViewerBody`, with its
 * filename + download in the header strip.
 */
export function AttachmentViewerModal({ attachment, onClose }: AttachmentViewerModalProps) {
  const isOpen = attachment !== null
  const kind = attachment ? getAttachmentKind(attachment) : 'other'
  if (attachment && kind === 'image') return <ImageLightbox attachment={attachment} onClose={onClose} />

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" motionPreset="slideInBottom">
      <ModalOverlay bg="rgba(8, 9, 12, 0.92)" backdropFilter="blur(2px)" />
      <ModalContent
        bg="transparent"
        boxShadow="none"
        m={0}
        h="screen"
        maxH="screen"
        display="flex"
        flexDirection="column"
      >
        {attachment && (
          <>
            <ViewerHeader attachment={attachment} onClose={onClose} />
            <ModalBody
              flex={1}
              display="flex"
              alignItems="center"
              justifyContent="center"
              p={{ base: 'md', md: 'xl' }}
              minH={0}
            >
              <ViewerBody attachment={attachment} kind={kind} />
            </ModalBody>
          </>
        )}
      </ModalContent>
    </Modal>
  )
}
