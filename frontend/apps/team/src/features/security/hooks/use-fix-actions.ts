import { useState } from 'react'
import pluralize from 'pluralize'
import type { FixTicket } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { settleAll } from '@blacksmith/common/utils'
import { useToast } from '@blacksmith/ui-kit'
import { useCreateFixTicket, useMuteFindings } from '@/api/hooks/security'
import { useCurrentProject } from '@/shared/hooks'
import { useAppProjectLinks } from '@/shared/project-links'
import type { SprintTarget } from '@/shared/utils/sprint-targets'
import { fixActions, fixTicketPickerCopy, type FixGroup, type FixTab } from '../utils'

/** Fixes waiting for the reader to pick the sprint their tickets go into, and what to do once they are written. */
interface PendingTickets {
  groups: readonly FixGroup[]
  onDone?: () => void
}

/** What an opened fix offers the reader, muting its findings or opening them again, writing its ticket into the
 *  sprint they pick (the backlog unless they pick another), and where its ticket is. The findings are read again
 *  after each, so the opened fix shows the change. */
export function useFixActions(projectId: string) {
  const toast = useToast()
  const { project } = useCurrentProject()
  const links = useAppProjectLinks()
  const mute = useMuteFindings(projectId)
  const create = useCreateFixTicket(projectId)
  const [pending, setPending] = useState<PendingTickets | null>(null)
  const [isWriting, setIsWriting] = useState(false)
  const may = { mute: Boolean(project?.can_manage), ticket: Boolean(project?.can_manage_sprints) }
  const failed = useFailureToast()
  const ids = (group: FixGroup) => group.findings.map((finding) => finding.id)

  /** A ticket for each fix, written together into `target`; one toast for how many went in, one for any that did
   *  not. */
  const write = (target: SprintTarget) => {
    if (!pending) return
    const { groups, onDone } = pending
    setIsWriting(true)
    settleAll<FixTicket>(
      groups.map(
        (group) => (callbacks) =>
          create.mutate(
            { path: { project_id: projectId }, body: { finding_ids: ids(group), sprint_id: target.id } },
            callbacks,
          ),
      ),
      ({ done, failed: refused }) => {
        setIsWriting(false)
        setPending(null)
        if (done.length)
          toast({ intent: 'success', title: `${pluralize('fix ticket', done.length, true)} added to ${target.label}` })
        if (refused[0]) failed(`${pluralize('ticket', refused.length, true)} not written`)(refused[0])
        onDone?.()
      },
    )
  }

  return {
    /** What the reader may do: mute findings, and add tickets to the sprint. */
    may,
    offered: (group: FixGroup, tab: FixTab) => fixActions(group, tab, may),
    isMuting: mute.isPending,
    /** Tickets are being written into the sprint picked. */
    isWriting,
    /** Mutes its findings, with why when given, or opens them again. `onDone` once it worked. */
    setMuted: (group: FixGroup, muted: boolean, note = '', onDone?: () => void) =>
      mute.mutate(
        { path: { project_id: projectId }, body: { finding_ids: ids(group), muted, note } },
        {
          onSuccess: () => {
            toast({ intent: 'success', title: muted ? 'Muted: scans keep it muted' : 'Opened again' })
            onDone?.()
          },
          onError: failed(muted ? 'Could not mute it' : 'Could not open it again'),
        },
      ),
    /** Asks which sprint the fixes' tickets go into; `onDone` once they are written. */
    writeTickets: (groups: readonly FixGroup[], onDone?: () => void) => setPending({ groups, onDone }),
    /** The sprint picker the tickets wait on. */
    picker: {
      isOpen: pending !== null,
      ...fixTicketPickerCopy(pending?.groups.length ?? 1),
      onClose: () => setPending(null),
      onPick: write,
    },
    ticketHref: (ticket: FixTicket) => links.task(ticket.sprint_id, ticket.id),
  }
}

export type FixActionsApi = ReturnType<typeof useFixActions>
