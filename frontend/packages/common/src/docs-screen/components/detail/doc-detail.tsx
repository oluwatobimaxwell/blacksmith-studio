import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocBody } from './doc-body'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocFile } from '../file/doc-file'
import { DocHeader } from './doc-header'

interface DocDetailProps {
  doc: ProjectDocument
  actions?: ReactNode
  /** The header's line of who wrote it and when. */
  showMeta?: boolean
}

/**
 * A document, on the page rather than in a box.
 *
 * It was wrapped in an outlined card on a surface of its own, which is
 * what you do to one thing among several. This page is the document:
 * there is nothing for a border to separate it from, and the card's
 * padding was taken out of the only thing that matters here, which is
 * how wide the text is.
 */
export function DocDetail({ doc, actions, showMeta }: DocDetailProps) {
  return (
    <Flex direction="column" gap="xl" as="article">
      <DocHeader doc={doc} actions={actions} showMeta={showMeta} />
      {isUploadedFile(doc) && <DocFile doc={doc} />}
      {/* An uploaded doc is its file; it has words of its own only when someone wrote them. */}
      {(!isUploadedFile(doc) || doc.body) && <DocBody body={doc.body ?? ''} title={doc.title} />}
    </Flex>
  )
}
