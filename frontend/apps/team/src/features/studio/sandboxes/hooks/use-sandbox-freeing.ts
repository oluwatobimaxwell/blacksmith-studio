import { useState } from 'react'
import { getErrorMessage } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useFreeSandbox } from '@/api/hooks/project-sandboxes'
import type { SandboxEntry } from '../utils'

/** Freeing sandboxes from a list: at once when nothing works in one, and asked first when an agent's turn does, since
 *  freeing it stops that turn. Each is freed through its own project. */
export function useSandboxFreeing() {
  const free = useFreeSandbox()
  const toast = useToast()
  const [toStop, setToStop] = useState<SandboxEntry | null>(null)

  const send = (entry: SandboxEntry, stopTurn: boolean) =>
    free.mutate(
      { path: { project_id: entry.sandbox.project_id, sandbox_id: entry.sandbox.id }, body: { stop_turn: stopTurn } },
      {
        onSuccess: (answer) => {
          setToStop(null)
          toast({
            intent: 'success',
            title: answer.outcome === 'stopping' ? 'Stopping the turn' : 'Freeing the agent computer',
            description:
              answer.outcome === 'stopping'
                ? 'What it changed is pushed first. Its computer then goes to the turn waiting longest.'
                : 'Its work is kept for its chat or ticket. The computer goes to the turn waiting longest.',
          })
        },
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not free it', description: getErrorMessage(error) }),
      },
    )

  return {
    freeingId: free.isPending ? free.variables?.path.sandbox_id : undefined,
    /** Free it now, or for one an agent works in ask first. */
    onFree: (entry: SandboxEntry) => (entry.sandbox.is_busy ? setToStop(entry) : send(entry, false)),
    toStop,
    onStop: () => toStop && send(toStop, true),
    onKeep: () => setToStop(null),
    isStopping: free.isPending && toStop !== null,
  }
}
