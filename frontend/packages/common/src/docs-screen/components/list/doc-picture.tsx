import { Box } from '@chakra-ui/react'
import type { ProjectDocument } from '@blacksmith/api'
import { docExcerpt, docFileKind } from '../../utils'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocExcerpt } from './doc-excerpt'
import { DocMark } from './doc-mark'
import { DocUnreadDot } from './doc-unread-dot'

interface Props {
  doc: ProjectDocument
  /** A written one shows how it starts. */
  showsExcerpt?: boolean
}

/** A picture of a doc for the top of its card: an uploaded image itself, how a written one starts, otherwise what kind
 *  of thing it is; a dot in the corner while it is unread. */
export function DocPicture({ doc, showsExcerpt = false }: Props) {
  const isImage = isUploadedFile(doc) && docFileKind(doc).kind === 'image'
  const excerpt = showsExcerpt && !isUploadedFile(doc) ? docExcerpt(doc) : ''
  return (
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
}
