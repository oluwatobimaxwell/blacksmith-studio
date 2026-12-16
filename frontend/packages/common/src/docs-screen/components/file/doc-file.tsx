import { AttachmentViewerModal, Flex, useDisclosure } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { docAttachment, docFileKind } from '../../utils'
import { DocFilePreview } from './doc-file-preview'
import { DocFileToolbar } from './doc-file-toolbar'

interface Props {
  doc: ProjectDocument
  /** The file as the whole of a view, edge to edge, with no toolbar: where whatever holds it already names it and
   *  offers the download. */
  isFilling?: boolean
}

/** An uploaded doc's file: shown where it can be, and in the viewer on request. */
export function DocFile({ doc, isFilling = false }: Props) {
  const viewer = useDisclosure()
  const { kind, isShownInPlace, isFramed } = docFileKind(doc)
  const preview = (
    <DocFilePreview
      doc={doc}
      kind={kind}
      isShownInPlace={isShownInPlace}
      isFramed={isFramed}
      onFullScreen={viewer.onOpen}
      isFilling={isFilling}
    />
  )
  return (
    <>
      {isFilling ? (
        preview
      ) : (
        <Flex direction="column" gap="md">
          <DocFileToolbar doc={doc} onFullScreen={viewer.onOpen} />
          {preview}
        </Flex>
      )}
      <AttachmentViewerModal attachment={viewer.isOpen ? docAttachment(doc) : null} onClose={viewer.onClose} />
    </>
  )
}
