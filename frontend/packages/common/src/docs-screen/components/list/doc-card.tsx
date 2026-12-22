import type { ProjectDocument } from '@blacksmith/api'
import { useProjectLinks } from '../../../project-links'
import { docRef, docSubtitle } from '../../utils'
import { DocCardFrame } from './doc-card-frame'
import { DocPicture } from './doc-picture'

interface Props {
  doc: ProjectDocument
  /** On a page beside the studio's sidebar: a flat card, a written one showing how it starts. */
  isOnPage?: boolean
}

/** A doc in the grid: a picture of it on top, then its title and the line under it. */
export function DocCard({ doc, isOnPage = false }: Props) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <DocCardFrame
      doc={docRef(doc, to)}
      picture={<DocPicture doc={doc} showsExcerpt={isOnPage} />}
      subtitle={docSubtitle(doc)}
      isFlat={isOnPage}
    />
  )
}
