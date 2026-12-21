import type { ProjectDocument } from '@blacksmith/api'
import { RecordRow } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import { DocMark, DocUnreadDot } from '@blacksmith/common/docs-screen'

/** One artifact changed lately, as a row of the page's list: what it is, who changed it and when, and a dot if the
 *  reader has not seen the change. */
export function RecentDocRow({ doc, href }: { doc: ProjectDocument; href: string }) {
  return (
    <RecordRow
      isOnPage
      to={href}
      start={<DocMark doc={doc} />}
      title={doc.title}
      subtitle={[doc.author?.name, formatRelativeTime(doc.updated_at)].filter(Boolean).join(' · ')}
      end={!doc.is_read && <DocUnreadDot />}
    />
  )
}
