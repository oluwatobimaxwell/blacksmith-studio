import { useState, type DragEvent } from 'react'
import { startThreatDrag } from '@/features/studio/composer/utils/threat-drag'
import { useOpenStudioPanel } from '@/features/studio-panel'
import { toThreatRef, type FixGroup, type FixTab, type FixActionsApi } from '@/features/security'

/** Fixes picked on the To fix tab to write tickets for together, once asked for: only those without a ticket, for
 *  whoever may add to the sprint. Put away, and cleared, once their tickets are written or it is cancelled.
 *  A fix to fix drags onto the security teammate's chat, and so does every fix picked with it. */
export function useFixSelection(groups: readonly FixGroup[], tab: FixTab, actions: FixActionsApi) {
  const openChat = useOpenStudioPanel()
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [isSelecting, setIsSelecting] = useState(false)
  /** Picking is offered here: on the To fix tab, to whoever may add to the sprint, with a fix left to ticket. */
  const isOn = tab === 'open' && actions.may.ticket
  const pickable = isOn ? groups.filter((group) => !group.ticket) : []
  const isPicking = isOn && isSelecting
  const selected = pickable.filter((group) => picked.has(group.key))
  const stop = () => {
    setPicked(new Set())
    setIsSelecting(false)
  }
  return {
    /** Picking can be asked for. */
    canStart: isOn && pickable.length > 0,
    isPicking,
    start: () => setIsSelecting(true),
    stop,
    /** Whether a fix shows its box: while picking, with no ticket yet. */
    canPick: (group: FixGroup) => isPicking && !group.ticket,
    isPicked: (group: FixGroup) => picked.has(group.key),
    toggle: (group: FixGroup) =>
      setPicked((was) => {
        const next = new Set(was)
        if (next.has(group.key)) next.delete(group.key)
        else next.add(group.key)
        return next
      }),
    /** Hands the fix dragged, or every fix picked when it is one of them, to the chat, which comes out beside the page
     *  once the drag is under way, where the page has it in reach: hiding where it came from as it starts would end
     *  the drag. Left out with nothing left to fix. */
    drag:
      tab === 'open'
        ? (event: DragEvent, group: FixGroup) => {
            const dragged = picked.has(group.key) && selected.length > 1 ? selected : [group]
            startThreatDrag(event.dataTransfer, dragged.map(toThreatRef))
            if (openChat) setTimeout(openChat)
          }
        : undefined,
    count: selected.length,
    pickableCount: pickable.length,
    pickAll: () => setPicked(new Set(pickable.map((group) => group.key))),
    isCreating: actions.isWriting,
    /** Asks where their tickets go, and puts the picking away once they are written. */
    createTickets: () => actions.writeTickets(selected, stop),
  }
}

export type FixSelection = ReturnType<typeof useFixSelection>
