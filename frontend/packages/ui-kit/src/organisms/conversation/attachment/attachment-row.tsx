import { HStack } from '@chakra-ui/react'
import { RowThumb } from './row-thumb'
import { useAttachmentGallery } from './use-attachment-gallery'
import { rowOverflow } from './utils'
import { AttachmentViewerModal } from './viewer-modal'
import type { ConversationAttachment } from '../types'

interface AttachmentRowProps {
  attachments: ConversationAttachment[]
  /** The most thumbnails shown; the last of them carries how many more there are. */
  max?: number
  /** Taking a file off the row, offered in the viewer, so one counted in "+2" can go too; left out, there is none. */
  onRemove?: (attachment: ConversationAttachment) => void
  isRemoving?: boolean
}

/** Files in one row of small thumbnails, the rest counted on the last one. Any of them opens the viewer, which steps
 *  through them all. */
export function AttachmentRow({ attachments, max = 4, onRemove, isRemoving }: AttachmentRowProps) {
  const gallery = useAttachmentGallery(attachments.length)
  const { shown, more } = rowOverflow(attachments.length, max)
  const open = gallery.index === null ? null : (attachments[gallery.index] ?? null)
  return (
    <>
      <HStack spacing="sm">
        {attachments.slice(0, shown).map((attachment, at) => (
          <RowThumb
            key={attachment.id}
            attachment={attachment}
            more={at === shown - 1 ? more : 0}
            onOpen={() => gallery.open(at)}
          />
        ))}
      </HStack>
      <AttachmentViewerModal
        attachment={open}
        onClose={gallery.close}
        removal={open && onRemove ? { onRemove: () => onRemove(open), isRemoving } : undefined}
        step={
          attachments.length > 1 && gallery.index !== null
            ? {
                label: `${gallery.index + 1} of ${attachments.length}`,
                onPrevious: gallery.previous,
                onNext: gallery.next,
              }
            : undefined
        }
      />
    </>
  )
}
