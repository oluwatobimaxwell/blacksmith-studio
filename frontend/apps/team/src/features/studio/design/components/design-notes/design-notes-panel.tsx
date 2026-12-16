import type { ReactNode } from 'react'
import { StickyNote } from 'lucide-react'
import type { ChatTarget } from '@/api/hooks/chat'
import { EmptyState, Flex } from '@blacksmith/ui-kit'
import { ListFrame } from '@/shared/components/list-frame'
import { useDesignNotes } from '../../hooks/use-design-notes'
import { BarOverReading } from '../../../screen/components/layout/bar-over-reading'
import { SketchEditor } from '../sketch/sketch-editor'
import { DesignNoteGroup } from './design-note-group'
import { ReviewNotesHeader } from './review-notes-header'

interface Props {
  target: ChatTarget
  /** What the reviews are on, code or design, at the top's start. */
  /** The tabs between code and design, given what goes at their far end. */
  switcher: (end: ReactNode) => ReactNode
}

/** The Reviews tab on the design: where its notes stand and sending the open ones on, then the notes by what they need,
 *  at the width of the studio's other pages. They are written from the page, and an open one drags onto the chat. */
export function DesignNotesPanel({ target, switcher }: Props) {
  const notes = useDesignNotes(target)
  return (
    <BarOverReading
      bar={
        <ReviewNotesHeader
          switcher={switcher}
          tally={notes.tally}
          toChat={notes.canReview ? notes.toChat : null}
          noun="open note"
        />
      }
    >
      <Flex direction="column" gap="lg" flex={1}>
        {notes.total === 0 ? (
          <EmptyState
            flex={1}
            justify="center"
            icon={<StickyNote size={20} aria-hidden />}
            title="No notes yet"
            description={
              notes.canReview
                ? 'Look over the page, then add a note or snip it from the bar over the page. Each note keeps the page and width it was written at.'
                : 'Notes on how the change looks show here once the reviewer writes them.'
            }
          />
        ) : (
          <ListFrame>
            {notes.groups.map((group) => (
              <DesignNoteGroup key={group.state} group={group} notes={notes} />
            ))}
          </ListFrame>
        )}
      </Flex>
      <SketchEditor {...notes.redraw.editor} />
    </BarOverReading>
  )
}
