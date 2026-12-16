import type { DragEvent } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { DocMark, DocUnreadDot, docRef, startDocDrag } from '@blacksmith/common/docs-screen'
import { InnerSidebarItem } from '@/shared/components/studio-frame'

interface Props {
  doc: ProjectDocument
  /** Where it opens: an address, or, where it opens in place, what opens it. */
  to: string | (() => void)
  /** Its own page, which the chat opens it at once dropped there. */
  href: string
  meta?: string
  isActive: boolean
}

/** One artifact in a sidebar: its mark, its title, and a dot while unread. It drags onto a chat. */
export function DocSidebarItem({ doc, to, href, meta, isActive }: Props) {
  return (
    <InnerSidebarItem
      to={to}
      label={doc.title}
      meta={meta}
      icon={<DocMark doc={doc} size="xs" />}
      end={doc.is_read ? undefined : <DocUnreadDot />}
      isActive={isActive}
      onDragStart={(event: DragEvent) => startDocDrag(event.dataTransfer, docRef(doc, href))}
    />
  )
}
