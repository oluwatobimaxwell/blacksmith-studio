import { Link as RouterLink } from 'react-router-dom'
import type { ProjectDocument } from '@blacksmith/api'
import { PictureCard } from '@blacksmith/ui-kit'
import { docRef, docShortWhen, startDocDrag } from '@blacksmith/common/docs-screen'
import { useProjectLinks } from '@blacksmith/common/project-links'
import { DocCardPicture } from './doc-card-picture'

/** An artifact changed lately, as a card under a chat's box: what kind it is and how it starts, then its title and
 *  when it changed; it opens the artifact, and dropped on the chat it is added to the message. */
export function RecentDocCard({ doc }: { doc: ProjectDocument }) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <PictureCard
      picture={<DocCardPicture doc={doc} />}
      title={doc.title}
      end={docShortWhen(doc)}
      to={to}
      linkAs={RouterLink}
      onDragStart={(event) => startDocDrag(event.dataTransfer, docRef(doc, to))}
    />
  )
}
