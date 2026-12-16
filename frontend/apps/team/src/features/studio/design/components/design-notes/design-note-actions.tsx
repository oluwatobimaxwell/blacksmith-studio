import { DesignNoteStateEnum } from '@blacksmith/api'
import { Button, Flex } from '@blacksmith/ui-kit'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { DESIGN_NOTE_STATES } from '../../utils/design-note-states'
import { AddToChatButton } from './add-to-chat-button'

interface Props {
  state: DesignNoteStateEnum
  /** Moves it on; left out where the reader may not. */
  onMove?: (next: DesignNoteStateEnum) => void
  /** Passes the note to the teammate's chat, where it can go. Offered while it is open. */
  onSend?: () => void
  /** Who it goes to, shown as the way to send it. */
  teammate?: StudioPerson
}

/** What the reviewer can do with a note, or a review comment, in the state it is in, and passing an open one to the
 *  teammate by their face. Inside a note's row they show on hover, except for a fix waiting to be confirmed, which is
 *  what the row is for. */
export function DesignNoteActions({ state, onMove, onSend, teammate }: Props) {
  const canSend = onSend && teammate && state === DesignNoteStateEnum.OPEN
  return (
    <Flex
      className="note-actions"
      data-always={state === DesignNoteStateEnum.ADDRESSED || undefined}
      gap="2px"
      mr="-6px"
      flexShrink={0}
      align="center"
    >
      {onMove &&
        DESIGN_NOTE_STATES[state].actions.map((action) => (
          <Button
            key={action.label}
            size="xs"
            h="22px"
            px="6px"
            fontSize="11.5px"
            variant={action.variant}
            onClick={() => onMove(action.next)}
          >
            {action.label}
          </Button>
        ))}
      {canSend && <AddToChatButton teammate={teammate} onClick={onSend} />}
    </Flex>
  )
}
