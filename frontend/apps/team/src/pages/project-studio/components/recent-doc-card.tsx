import type { ProjectDocument } from '@blacksmith/api'
import { PictureCard } from '@blacksmith/ui-kit'
import { DocPicture, docRef, docShortWhen, type DocRef } from '@blacksmith/common/docs-screen'
import { useProjectLinks } from '@blacksmith/common/project-links'

interface Props {
  doc: ProjectDocument
  onPick: (doc: DocRef) => void
}

/** An artifact changed lately, as a card under a chat's box: its picture, its title and when it changed. */
export function RecentDocCard({ doc, onPick }: Props) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <PictureCard
      picture={<DocPicture doc={doc} />}
      title={doc.title}
      end={docShortWhen(doc)}
      onClick={() => onPick(docRef(doc, to))}
    />
  )
}
