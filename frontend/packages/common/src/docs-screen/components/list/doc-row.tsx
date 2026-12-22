import { Flex, RecordRow, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { useProjectLinks } from '../../../project-links'
import { sentenceCase } from '../../../activity-log/sentence-case'
import { docRef, docSubtitle, docWhen, startDocDrag } from '../../utils'
import { DocMark } from './doc-mark'
import { DocUnreadDot } from './doc-unread-dot'

interface Props {
  doc: ProjectDocument
  /** In a page's own list, as Claude lists artifacts: the type's glyph in its colour, the title, and when it changed
   *  at the end. */
  isOnPage?: boolean
}

/**
 * A document in the list: what it is at a glance, its title, then what kind it is (or the file's type and size), who
 * made it and when, with a dot while there is something the reader has not seen; in a page's own list, only when it
 * changed, at the end. The summary and who
 * has read it are on the doc's own page. It drags onto a chat, to be asked about.
 */
export function DocRow({ doc, isOnPage = false }: Props) {
  const to = useProjectLinks().doc(doc.id)
  return (
    <RecordRow
      to={to}
      aria-label={doc.title}
      start={<DocMark doc={doc} isBare={isOnPage} />}
      isOnPage={isOnPage}
      isRoomy={isOnPage}
      title={doc.title}
      subtitle={isOnPage ? undefined : docSubtitle(doc)}
      end={
        (isOnPage || !doc.is_read) && (
          <Flex align="center" gap="sm">
            {isOnPage && (
              <Text as="span" fontSize="13px" color="ink.faint" whiteSpace="nowrap">
                {sentenceCase(docWhen(doc))}
              </Text>
            )}
            {!doc.is_read && <DocUnreadDot />}
          </Flex>
        )
      }
      onDragStart={(event) => startDocDrag(event.dataTransfer, docRef(doc, to))}
    />
  )
}
