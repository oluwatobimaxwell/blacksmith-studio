import type { ProjectDocument } from '@blacksmith/api'
import { PictureCard } from '@blacksmith/ui-kit'
import { docRef, docShortWhen, type DocRef } from '@blacksmith/common/docs-screen'
import { useProjectLinks } from '@blacksmith/common/project-links'
import { DocCardPicture } from './doc-card-picture'

interface Props {
  doc: ProjectDocument
  onPick: (doc: DocRef) => void
}

/** An artifact changed lately, as a card under a chat's box: what kind it is and how it
 *  starts, then its title and when it changed. */
export function RecentDocCard({ doc, onPick }: Props) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <PictureCard
      picture={<DocCardPicture doc={doc} />}
      title={doc.title}
      end={docShortWhen(doc)}
      onClick={() => onPick(docRef(doc, to))}
    />
  )
}
