import { Box, Flex } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { Modal, ModalContent, ModalOverlay } from '../../../atoms/modal'
import { Text } from '../../../atoms/text'
import { attachmentSrc } from './utils'
import type { ConversationAttachment } from '../types'

interface ImageLightboxProps {
  attachment: ConversationAttachment
  onClose: () => void
}

/** A picture over the page it was opened from, dimmed behind it: no header, a close button on its corner and its name
 *  under it. A click outside or Esc closes it. */
export function ImageLightbox({ attachment, onClose }: ImageLightboxProps) {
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
      >
        <Flex position="relative" pointerEvents="auto">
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
          <Box
            as="button"
            type="button"
            onClick={onClose}
            aria-label="Close attachment viewer"
            position="absolute"
            top="8px"
            right="8px"
            w="28px"
            h="28px"
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            borderRadius="full"
            color="white"
            bg="rgba(0,0,0,0.55)"
            backdropFilter="blur(4px)"
            cursor="pointer"
            transition="background 0.12s ease"
            _hover={{ bg: 'rgba(0,0,0,0.75)' }}
            _focusVisible={{ outline: '2px solid rgba(255,255,255,0.6)', outlineOffset: '2px' }}
          >
            <X size={14} aria-hidden />
          </Box>
        </Flex>
        <Text as="span" fontSize="13px" color="white" noOfLines={1} maxW="full" title={attachment.name}>
          {attachment.name}
        </Text>
      </ModalContent>
    </Modal>
  )
}
