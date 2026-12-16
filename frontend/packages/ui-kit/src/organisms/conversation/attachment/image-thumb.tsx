import { Box, Flex } from '@chakra-ui/react'
import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { Skeleton } from '../../../atoms/skeleton'
import { Text } from '../../../atoms/text'
import { attachmentSrc } from './utils'
import type { ConversationAttachment } from '../types'

export const IMAGE_THUMB_MAX_W = 240
export const IMAGE_THUMB_MAX_H = 240

interface ImageThumbProps {
  attachment: ConversationAttachment
}

/**
 * Inline image thumbnail used inside `AttachmentTile`. Renders an
 * actual `<img>` (not a tiny chip) up to `IMAGE_THUMB_MAX_*`. While
 * the image is downloading, a skeleton fills the slot so the
 * filename alt-text doesn't flash through. Shows a
 * "Preview unavailable" placeholder if the URL is missing or the
 * image errors out.
 */
export function ImageThumb({ attachment }: ImageThumbProps) {
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)
  const src = attachmentSrc(attachment)

  if (!src || errored) {
    return (
      <Flex
        align="center"
        justify="center"
        w={`${IMAGE_THUMB_MAX_W}px`}
        h="120px"
        bg="surface.canvas"
        border="1px solid"
        borderColor="border.subtle"
        borderRadius="md"
        color="ink.faint"
        gap="xs"
      >
        <ImageOff size={16} aria-hidden />
        <Text as="span" fontSize="12px" color="ink.faint">
          Preview unavailable
        </Text>
      </Flex>
    )
  }

  return (
    <Box
      position="relative"
      display="inline-block"
      maxW={`${IMAGE_THUMB_MAX_W}px`}
      minW={loaded ? undefined : `${IMAGE_THUMB_MAX_W}px`}
      minH={loaded ? undefined : '120px'}
    >
      {!loaded && (
        <Skeleton
          position="absolute"
          inset={0}
          borderRadius="md"
          startColor="surface.canvas"
          endColor="surface.raised"
        />
      )}
      <Box
        as="img"
        src={src}
        alt={attachment.name}
        display="block"
        maxW={`${IMAGE_THUMB_MAX_W}px`}
        maxH={`${IMAGE_THUMB_MAX_H}px`}
        w="auto"
        h="auto"
        borderRadius="md"
        border="1px solid"
        borderColor="border.subtle"
        objectFit="cover"
        bg="surface.canvas"
        opacity={loaded ? 1 : 0}
        transition="opacity 0.2s ease"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
      />
    </Box>
  )
}
