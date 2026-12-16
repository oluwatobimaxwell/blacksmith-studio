import { MapPin } from 'lucide-react'
import type { DesignNote } from '@blacksmith/api'
import { Button, Text, Tooltip } from '@blacksmith/ui-kit'
import { designNoteWhere } from '../../utils/design-note-where'
import { screenWidthIcon, screenWidthLabel } from '@/shared/utils/screen-widths'
import { pagePath } from '../../utils/page-path'

interface Props {
  note: Pick<DesignNote, 'page_url' | 'width'>
  /** Opens the page in the frame; without it the place is only said. */
  onShow?: () => void
}

/** Where a note was seen: a chip with the width's icon and the page's path that opens the page at its width, or the
 *  same in words where there is no frame. */
export function DesignNotePlace({ note, onShow }: Props) {
  const where = designNoteWhere(note)
  if (!where) return null
  const icon = screenWidthIcon(note.width) ?? <MapPin size={12} aria-hidden />
  const width = screenWidthLabel(note.width)
  if (!onShow || !note.page_url) {
    return (
      <Text fontSize="11.5px" color="ink.muted">
        {where}
      </Text>
    )
  }
  return (
    <Tooltip label={`Open ${note.page_url}${width ? ` at ${width}` : ''}`} openDelay={400}>
      <Button
        size="xs"
        variant="subtle"
        h="20px"
        px="4px"
        ml="-4px"
        flexShrink={1}
        maxW="full"
        minW={0}
        iconSpacing="5px"
        fontSize="11px"
        fontWeight={500}
        color="ink.muted"
        leftIcon={icon}
        aria-label={where}
        onClick={onShow}
      >
        <Text as="span" isTruncated color="inherit" fontSize="inherit" fontFamily="mono">
          {pagePath(note.page_url)}
        </Text>
      </Button>
    </Tooltip>
  )
}
