import { useMemo, useState } from 'react'
import { getErrorMessage, type ProjectSandbox } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useTeammates } from '@/api/hooks/ai'
import { type SandboxScope, useFreeSandbox, useProjectSandboxes } from '@/api/hooks/project-sandboxes'
import { agentName, lockedWords, machinesInUse, noSandboxWords, sandboxLine, sandboxTitle } from '../utils'

export interface SandboxEntry {
  sandbox: ProjectSandbox
  title: string
  line: string
  /** Said in place of freeing it for a reader who may not. */
  locked: string
  /** The agent whose turn runs in it, for the stop's question; null when no turn does. */
  agent: string | null
}

/** The sandboxes for a chat's drawer, while open: the project's, the workspace's other projects', or all of them, as
 *  the reader picks. Each with its words, freed through its own project: at once when nothing works in it, and asked
 *  first when an agent's turn does, since freeing it stops that turn. */
export function useSandboxesDrawer(projectId: string, isOpen: boolean) {
  const [scope, setScope] = useState<SandboxScope>('project')
  const list = useProjectSandboxes(projectId, scope, isOpen)
  const teammates = useTeammates(isOpen ? projectId : undefined)
  const free = useFreeSandbox(projectId)
  const toast = useToast()
  const [toStop, setToStop] = useState<SandboxEntry | null>(null)

  const entries = useMemo<SandboxEntry[]>(
    () =>
      (list.data?.sandboxes ?? []).map((sandbox) => {
        const agent = agentName(teammates.data, sandbox.agent_slug)
        return {
          sandbox,
          title: sandboxTitle(sandbox),
          line: sandboxLine(sandbox, agent, scope !== 'project'),
          locked: lockedWords(sandbox),
          agent,
        }
      }),
    [list.data?.sandboxes, teammates.data, scope],
  )

  const send = (entry: SandboxEntry, stopTurn: boolean) =>
    free.mutate(
      { path: { project_id: entry.sandbox.project_id, sandbox_id: entry.sandbox.id }, body: { stop_turn: stopTurn } },
      {
        onSuccess: (answer) => {
          setToStop(null)
          toast({
            intent: 'success',
            title: answer.outcome === 'stopping' ? 'Stopping the turn' : 'Freeing the sandbox',
            description:
              answer.outcome === 'stopping'
                ? 'What it changed is pushed first. Its machine then goes to the turn waiting longest.'
                : 'Its work is kept for its chat or ticket. Its machine goes to the turn waiting longest.',
          })
        },
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not free it', description: getErrorMessage(error) }),
      },
    )

  return {
    entries,
    summary: list.data ? machinesInUse(list.data.in_use, list.data.limit) : '',
    scope,
    onScope: setScope,
    empty: noSandboxWords(scope, list.data?.in_use ?? 0),
    isLoading: list.isLoading,
    freeingId: free.isPending ? free.variables?.path.sandbox_id : undefined,
    /** Free it now, or for one an agent works in ask first. */
    onFree: (entry: SandboxEntry) => (entry.sandbox.is_busy ? setToStop(entry) : send(entry, false)),
    toStop,
    onStop: () => toStop && send(toStop, true),
    onKeep: () => setToStop(null),
    isStopping: free.isPending && toStop !== null,
  }
}
