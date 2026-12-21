import { Box } from '@chakra-ui/react'
import type { ProjectDocument } from '@blacksmith/api'
import { useProjectLinks } from '../../../project-links'
import { docExcerpt, docFileKind, docRef, docSubtitle } from '../../utils'
import { DocCardFrame } from './doc-card-frame'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocExcerpt } from './doc-excerpt'
import { DocMark } from './doc-mark'
import { DocUnreadDot } from './doc-unread-dot'

interface Props {
  doc: ProjectDocument
  /** On a page beside the studio's sidebar: a flat card, a written one showing how it starts. */
  isOnPage?: boolean
}

/** A doc in the grid: a picture of it on top (an uploaded image itself, otherwise what kind of thing it is), then its
 *  title and the line under it. */
export function DocCard({ doc, isOnPage = false }: Props) {
  const to = useProjectLinks().doc(doc.id)
  const isImage = isUploadedFile(doc) && docFileKind(doc).kind === 'image'
  const excerpt = isOnPage && !isUploadedFile(doc) ? docExcerpt(doc) : ''
  const picture = (
    <>
      {isImage ? (
        <Box as="img" src={doc.file_url} alt="" w="full" h="full" objectFit="cover" />
      ) : excerpt ? (
        <DocExcerpt text={excerpt} />
      ) : (
        <DocMark doc={doc} size="lg" />
      )}
      {!doc.is_read && (
        <Box position="absolute" top="sm" right="sm">
          <DocUnreadDot />
        </Box>
      )}
    </>
  )
  return <DocCardFrame doc={docRef(doc, to)} picture={picture} subtitle={docSubtitle(doc)} isFlat={isOnPage} />
}
