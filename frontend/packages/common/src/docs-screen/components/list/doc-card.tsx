import { Box } from '@chakra-ui/react'
import type { ProjectDocument } from '@blacksmith/api'
import { useProjectLinks } from '../../../project-links'
import { docFileKind, docRef, docSubtitle } from '../../utils'
import { DocCardFrame } from './doc-card-frame'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocMark } from './doc-mark'
import { DocUnreadDot } from './doc-unread-dot'

/** A doc in the grid: a picture of it on top (an uploaded image itself, otherwise what kind of thing it is), then its
 *  title and the line under it. */
export function DocCard({ doc }: { doc: ProjectDocument }) {
  const to = useProjectLinks().doc(doc.id)
  const isImage = isUploadedFile(doc) && docFileKind(doc).kind === 'image'
  const picture = (
    <>
      {isImage ? (
        <Box as="img" src={doc.file_url} alt="" w="full" h="full" objectFit="cover" />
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
  return <DocCardFrame doc={docRef(doc, to)} picture={picture} subtitle={docSubtitle(doc)} />
}
