import { useRunPick } from '@blacksmith/ui-kit'
import type { LogSource } from '../log-snippet/log-snippet'
import { logRange } from '../log-snippet/log-range'
import { logSnippetOf } from '../log-snippet/log-snippet-of'
import { useLogHandoff } from '../log-snippet/use-log-handoff'
import type { LogViewerLine } from './log-viewer'

/** Lines of a log picked to hand to the chat beside it, as lines of code are picked: press a line's number, or the
 *  plus beside it, and drag, or Shift-press to stretch the pick; letting go opens a box under the last line to ask
 *  about them. Offered only where the log says where it came from and a chat takes lines; a pick past the lines
 *  shown, once they are narrowed, is no pick. */
export function useLogSelection(lines: readonly LogViewerLine[], source?: LogSource) {
  const handoff = useLogHandoff()
  const pick = useRunPick()
  const isLive = pick.isPicking && pick.to < lines.length
  const picked = isLive ? lines.slice(pick.from, pick.to + 1) : []
  return {
    canPick: handoff !== null && source !== undefined,
    isPicked: (index: number) => isLive && pick.isPicked(index),
    press: pick.press,
    enter: pick.enter,
    /** The line the open pick's box sits under; none while nothing is open. */
    openUnder: isLive && pick.isOpen ? pick.to : null,
    /** Which lines are picked, as the log counts them: "lines 575–579", "4 lines 23:16:00–23:16:32". */
    range: picked.length ? logRange(picked) : '',
    title: source?.title ?? '',
    /** Who a message sent now goes to. */
    to: handoff?.to ?? '',
    close: pick.close,
    /** Adds the lines picked to the chat's next message, with what was asked of them, and lets them go. */
    attach: (note: string) => {
      if (!handoff || !source || !picked.length) return
      handoff.attach(logSnippetOf(source, picked, note))
      pick.close()
    },
    /** Sends the lines picked to the chat now, what was asked of them as the message's words, and lets them go. */
    send: (note: string) => {
      if (!handoff || !source || !picked.length) return
      handoff.send(logSnippetOf(source, picked, note))
      pick.close()
    },
  }
}

export type LogSelection = ReturnType<typeof useLogSelection>
