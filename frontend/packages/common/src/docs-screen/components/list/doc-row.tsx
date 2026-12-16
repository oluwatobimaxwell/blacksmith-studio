import { RecordRow } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { useProjectLinks } from '../../../project-links'
import { docRef, docSubtitle, startDocDrag } from '../../utils'
import { DocMark } from './doc-mark'
import { DocUnreadDot } from './doc-unread-dot'

/**
 * A document in the list, on one line: what it is at a glance, its title, then what kind it is (or the file's type
 * and size), who made it and when, with a dot while there is something the reader has not seen. The summary and who
 * has read it are on the doc's own page. It drags onto a chat, to be asked about.
 */
export function DocRow({ doc }: { doc: ProjectDocument }) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <RecordRow
      to={to}
      aria-label={doc.title}
      start={<DocMark doc={doc} />}
      title={doc.title}
      subtitle={docSubtitle(doc)}
      end={doc.is_read ? undefined : <DocUnreadDot />}
      onDragStart={(event) => startDocDrag(event.dataTransfer, docRef(doc, to))}
    />
  )
}
