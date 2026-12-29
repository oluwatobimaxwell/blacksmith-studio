import { Box, Flex, HStack } from '@chakra-ui/react'
import { Download, Trash2, X } from 'lucide-react'
import { Text } from '../../../atoms/text'
import { formatBytes } from './utils'
import { VIEWER_BAR_BUTTON_LOOK } from './viewer-bar-button-look'
import type { ConversationAttachment } from '../types'
import type { ViewerRemoval } from './viewer-removal'

interface ViewerHeaderProps {
  attachment: ConversationAttachment
  onClose: () => void
  removal?: ViewerRemoval
}

/**
 * Top strip of the fullscreen viewer modal — filename + meta on the
 * left, a download CTA, a remove when offered, and a close button on the right. Owning the
 * close affordance here (instead of the absolute `ModalCloseButton`)
 * keeps it from sitting on top of the Download CTA.
 */
export function ViewerHeader({ attachment, onClose, removal }: ViewerHeaderProps) {
  const meta = [formatBytes(attachment.size), attachment.contentType].filter(Boolean).join(' · ')
  const href = attachment.url ?? attachment.previewUrl

  return (
    <Flex
      align="center"
      justify="space-between"
      px={{ base: 'md', md: 'xl' }}
      py="md"
      gap="md"
      bg="rgba(0,0,0,0.35)"
      color="white"
    >
      <Flex direction="column" minW={0} gap="sm">
        <Text as="span" fontSize="14px" fontWeight={600} color="white" noOfLines={1} title={attachment.name}>
          {attachment.name}
        </Text>
        {meta && (
          <Text as="span" fontSize="11px" color="rgba(255,255,255,0.6)" letterSpacing="0.02em">
            {meta}
          </Text>
        )}
      </Flex>

      <HStack gap="8px" flexShrink={0}>
        {href && (
          <Box
            as="a"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            download={attachment.name}
            {...VIEWER_BAR_BUTTON_LOOK}
            textDecoration="none"
          >
            <Download size={14} aria-hidden />
            Download
          </Box>
        )}
        {removal && (
          <Box
            as="button"
            type="button"
            onClick={removal.onRemove}
            disabled={removal.isRemoving}
            {...VIEWER_BAR_BUTTON_LOOK}
            border="none"
            cursor={removal.isRemoving ? 'default' : 'pointer'}
            opacity={removal.isRemoving ? 0.5 : 1}
          >
            <Trash2 size={14} aria-hidden />
            Remove
          </Box>
        )}
        <Box
          as="button"
          type="button"
          onClick={onClose}
          aria-label="Close attachment viewer"
          w="36px"
          h="36px"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          borderRadius="full"
          color="white"
          bg="rgba(255,255,255,0.12)"
          border="none"
          cursor="pointer"
          transition="background 0.12s ease"
          _hover={{ bg: 'rgba(255,255,255,0.22)' }}
          _focusVisible={{
            outline: '2px solid rgba(255,255,255,0.6)',
            outlineOffset: '2px',
          }}
        >
          <X size={16} aria-hidden />
        </Box>
      </HStack>
    </Flex>
  )
}
