import { Box } from '@chakra-ui/react'
import { useState } from 'react'
import { FileCard } from './file-card'
import { ImageThumb } from './image-thumb'
import { getAttachmentKind } from './utils'
import { AttachmentViewerModal } from './viewer-modal'
import type { ConversationAttachment } from '../types'

interface AttachmentTileProps {
  attachment: ConversationAttachment
  /** True when the surrounding bubble is the current user's. Controls
   *  which surface tone the file-card sits on so it reads against the
   *  bubble's tinted background. */
  isOwn: boolean
}

/**
 * In-bubble attachment tile. Images render as actual thumbnails, other
 * files as a compact card with kind icon + name + size. Tapping any
 * tile opens a fullscreen viewer modal that picks the right renderer.
 */
export function AttachmentTile({ attachment, isOwn }: AttachmentTileProps) {
  const [open, setOpen] = useState(false)
  const kind = getAttachmentKind(attachment)

  return (
    <>
      <Box
        as="button"
        type="button"
        onClick={() => setOpen(true)}
        bg="transparent"
        border="none"
        p={0}
        cursor="pointer"
        display="block"
        textAlign="left"
        borderRadius="md"
        transition="transform 0.12s ease, filter 0.12s ease"
        _hover={{ transform: 'translateY(-1px)', filter: 'brightness(0.97)' }}
        _focusVisible={{
          outline: '2px solid var(--chakra-colors-accent)',
          outlineOffset: '2px',
        }}
        aria-label={`View ${attachment.name}`}
      >
        {kind === 'image' ? (
          <ImageThumb attachment={attachment} />
        ) : (
          <FileCard attachment={attachment} kind={kind} isOwn={isOwn} />
        )}
      </Box>
      <AttachmentViewerModal attachment={open ? attachment : null} onClose={() => setOpen(false)} />
    </>
  )
}
