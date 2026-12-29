import { Box, Flex } from '@chakra-ui/react'
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { Modal, ModalContent, ModalOverlay } from '../../../atoms/modal'
import { Text } from '../../../atoms/text'
import { attachmentSrc } from './utils'
import type { ConversationAttachment } from '../types'
import type { GalleryStep } from './gallery-step'
import type { ViewerRemoval } from './viewer-removal'
import { LightboxButton } from './lightbox-button'
import { AFTER, BEFORE, BESIDE_CORNER, CORNER } from './lightbox-places'

interface ImageLightboxProps {
  attachment: ConversationAttachment
  onClose: () => void
  /** Its place among the pictures it was opened with; left out, it stands alone. */
  step?: GalleryStep
  /** Taking the picture off what it was opened from; left out, there is no control. */
  removal?: ViewerRemoval
}

/** A picture over the page it was opened from, dimmed behind it: no header, a close button on its corner and its name
 *  under it. A click outside or Esc closes it. Opened with others, arrows and the arrow keys step through them. */
export function ImageLightbox({ attachment, onClose, step, removal }: ImageLightboxProps) {
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') step?.onPrevious()
    if (event.key === 'ArrowRight') step?.onNext()
  }
  return (
    <Modal isOpen onClose={onClose} isCentered motionPreset="scale">
      <ModalOverlay bg="rgba(0, 0, 0, 0.6)" backdropFilter="none" />
      <ModalContent
        bg="transparent"
        boxShadow="none"
        border="none"
        borderRadius={0}
        overflow="visible"
        w="auto"
        maxW="90vw"
        my="auto"
        p={0}
        alignItems="center"
        gap="sm"
        pointerEvents="none"
        onKeyDown={step ? onKeyDown : undefined}
      >
        <Flex position="relative" pointerEvents="auto">
          {step && (
            <LightboxButton label="Previous" icon={ChevronLeft} size={36} onClick={step.onPrevious} place={BEFORE} />
          )}
          {step && <LightboxButton label="Next" icon={ChevronRight} size={36} onClick={step.onNext} place={AFTER} />}
          <Box
            as="img"
            src={attachmentSrc(attachment)}
            alt={attachment.name}
            display="block"
            maxW="90vw"
            maxH="80vh"
            objectFit="contain"
            borderRadius="md"
            boxShadow="0 24px 48px rgba(0,0,0,0.45)"
          />
          {removal && (
            <LightboxButton
              label={`Remove ${attachment.name}`}
              icon={Trash2}
              size={28}
              onClick={removal.onRemove}
              isDisabled={removal.isRemoving}
              place={BESIDE_CORNER}
            />
          )}
          <LightboxButton label="Close attachment viewer" icon={X} size={28} onClick={onClose} place={CORNER} />
        </Flex>
        <Text as="span" fontSize="13px" color="white" noOfLines={1} maxW="full" title={attachment.name}>
          {step ? `${step.label} · ${attachment.name}` : attachment.name}
        </Text>
      </ModalContent>
    </Modal>
  )
}
