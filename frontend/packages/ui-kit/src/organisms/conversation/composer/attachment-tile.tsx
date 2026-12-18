import { Box } from '@chakra-ui/react'
import { FileTypeIcon, fileNameParts } from '../../../molecules/file-type'
import { formatBytes } from '../attachment/utils'
import { AttachmentViewerModal } from '../attachment/viewer-modal'
import { ATTACHMENT_CARD_PX, AttachmentCard } from './attachment-card'
import { AttachmentRemove } from './attachment-remove'
import { useLocalAttachmentView } from './hooks/use-local-attachment-view'
import type { InternalAttachment } from './types'

interface Props {
  attachment: InternalAttachment
  onRemove: () => void
}

/** A file on the message before it is sent: a picture as its thumbnail, any other file as an `AttachmentCard` with its
 *  kind, name and size. Opens in the attachment viewer; a cross on its corner, shown on hover, takes it off. */
export function AttachmentTile({ attachment, onRemove }: Props) {
  const { file, previewUrl } = attachment
  const view = useLocalAttachmentView(attachment)
  const { stem, extension } = fileNameParts(file.name)
  const meta = [extension, formatBytes(file.size)].filter(Boolean).join(' · ')

  if (!previewUrl) {
    return (
      <>
        <AttachmentCard
          mark={<FileTypeIcon name={file.name} contentType={file.type} size="md" />}
          title={stem}
          meta={meta}
          tooltip={file.name}
          onOpen={view.open}
          openLabel={`View ${file.name}`}
          onRemove={onRemove}
          removeLabel={`Remove ${file.name}`}
        />
        <AttachmentViewerModal attachment={view.viewing} onClose={view.close} />
      </>
    )
  }

  return (
    <Box position="relative" role="group">
      <Box
        as="button"
        type="button"
        onClick={view.open}
        aria-label={`View ${file.name}`}
        title={file.name}
        display="block"
        p={0}
        bg="surface.canvas"
        border="1px solid"
        borderColor="border.subtle"
        borderRadius="lg"
        overflow="hidden"
        cursor="pointer"
        transition="border-color 0.12s ease"
        _hover={{ borderColor: 'border' }}
        _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
      >
        <Box
          as="img"
          src={previewUrl}
          alt=""
          w={`${ATTACHMENT_CARD_PX}px`}
          h={`${ATTACHMENT_CARD_PX}px`}
          objectFit="cover"
          display="block"
        />
      </Box>
      <AttachmentRemove label={`Remove ${file.name}`} onRemove={onRemove} />
      <AttachmentViewerModal attachment={view.viewing} onClose={view.close} />
    </Box>
  )
}
