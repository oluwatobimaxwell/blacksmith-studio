import type { ReactNode } from 'react'
import { MessageSquareCode } from 'lucide-react'
import { EmptyState, Flex } from '@blacksmith/ui-kit'
import { ListFrame } from '@/shared/components/list-frame'
import { useCodeReviewPanel } from '../../hooks/use-code-review-panel'
import type { StudioBranch } from '../../../utils/studio-branch'
import { BarOverReading } from '../../../screen/components/layout/bar-over-reading'
import { NoteGroup } from '../../../design/components/design-notes/note-group'
import { ReviewNotesHeader } from '../../../design/components/design-notes/review-notes-header'
import { CodeNoteCard } from './code-note-card'

interface Props {
  work: StudioBranch
  /** What the reviews are on, code or design, at the top's start. */
  /** The tabs between code and design, given what goes at their far end. */
  switcher: (end: ReactNode) => ReactNode
}

/** The Reviews tab on the code: where its comments stand and sending the open ones on, then the comments by what they
 *  need, at the width of the studio's other pages. They are written on the lines, and an open one drags onto the chat. */
export function CodeReviewPanel({ work, switcher }: Props) {
  const panel = useCodeReviewPanel(work)
  return (
    <BarOverReading
      bar={<ReviewNotesHeader switcher={switcher} tally={panel.tally} toChat={panel.toChat} noun="open comment" />}
    >
      <Flex direction="column" gap="lg" flex={1}>
        {panel.total === 0 ? (
          <EmptyState
            flex={1}
            justify="center"
            icon={<MessageSquareCode size={20} aria-hidden />}
            title="No review comments yet"
            description="Pick lines in the change, with the plus beside a line or a drag down the line numbers, and leave a comment on them."
          />
        ) : (
          <ListFrame>
            {panel.groups.map((group) => (
              <NoteGroup key={group.state} state={group.state} heading={group.heading} count={group.notes.length}>
                {group.notes.map((note) => (
                  <CodeNoteCard key={note.id} note={note} {...panel.cardOf(note)} />
                ))}
              </NoteGroup>
            ))}
          </ListFrame>
        )}
      </Flex>
    </BarOverReading>
  )
}
