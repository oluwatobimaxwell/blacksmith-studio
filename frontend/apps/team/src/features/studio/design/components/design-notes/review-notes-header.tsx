import type { ReactNode } from 'react'
import pluralize from 'pluralize'
import { Send } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { DesignNoteTally } from '../../utils/design-note-tally'
import { NoteTallyParts } from './note-tally-parts'

interface Props {
  /** The tabs between what the reviews are on, code or design, given what goes at their far end. */
  switcher: (end: ReactNode) => ReactNode
  tally: DesignNoteTally
  /** Passes every open one to the teammate; left out where they cannot go. */
  toChat: { teammateName: string; openCount: number; sendOpen: () => void } | null
  /** What an open one is called, for the send button. */
  noun: string
}

/** The top of the Reviews tab, one row the tab's width: what the reviews are on as tabs, and at their far end where
 *  they stand in a few words and sending the open ones to the teammate. */
export function ReviewNotesHeader({ switcher, tally, toChat, noun }: Props) {
  return switcher(
    <>
      {tally.total > 0 && <NoteTallyParts tally={tally} />}
      {!!toChat?.openCount && (
        <Button size="sm" variant="soft" leftIcon={<Send size={13} aria-hidden />} onClick={toChat.sendOpen}>
          Send {pluralize(noun, toChat.openCount, true)} to {toChat.teammateName}
        </Button>
      )}
    </>,
  )
}
