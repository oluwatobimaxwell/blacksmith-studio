import type { QueryKey } from '@tanstack/react-query'
import { useState } from 'react'
import type { Infrastructure, Machine } from '@blacksmith/api'
import { useRemoveMachine, useRenameMachine, useUpdateMachine } from '../../queries/machines'
import { handsOverFirst } from '../utils/hands-over-first'
import { useToast } from '@blacksmith/ui-kit'
import { useFailureToast } from '../../hooks/use-failure-toast'

/** Renaming a machine, updating its agent now, and removing it once confirmed: its agent then takes itself off the
 *  machine. The main server of several is handed over to another manager first, and removed once it is. */
export function useMachineEdits(
  orgId: string,
  infrastructures: readonly Infrastructure[],
  alsoShownIn: QueryKey[] = [],
  /** Told once a server is removed at once, rather than handed over first: its page goes back to the list. */
  onRemoved?: () => void,
) {
  const toast = useToast()
  const failed = useFailureToast()
  const rename = useRenameMachine(orgId)
  const remove = useRemoveMachine(orgId, alsoShownIn)
  const update = useUpdateMachine(orgId)
  const [renaming, setRenaming] = useState<{ machine: Machine; name: string } | null>(null)
  const [removing, setRemoving] = useState<Machine | null>(null)

  return {
    renaming,
    startRename: (machine: Machine) => setRenaming({ machine, name: machine.name }),
    setName: (name: string) => setRenaming((current) => (current ? { ...current, name } : current)),
    cancelRename: () => setRenaming(null),
    isRenaming: rename.isPending,
    saveRename: () => {
      if (!renaming?.name.trim()) return
      rename.mutate(
        { path: { org_id: orgId, machine_id: renaming.machine.id }, body: { name: renaming.name.trim() } },
        { onSuccess: () => setRenaming(null), onError: failed('Could not rename the machine') },
      )
    },
    isUpdating: update.isPending,
    update: (machine: Machine) =>
      update.mutate(
        { path: { org_id: orgId, machine_id: machine.id } },
        {
          onSuccess: () =>
            toast({
              intent: 'success',
              title: `Updating ${machine.name}`,
              description: 'It reconnects as itself in a few seconds, on the latest version.',
            }),
          onError: failed('Could not update the machine'),
        },
      ),
    removing,
    /** Whether the one being removed hands its infrastructure over first. */
    isHandingOver: !!removing && handsOverFirst(removing, infrastructures),
    startRemove: setRemoving,
    cancelRemove: () => setRemoving(null),
    isRemoving: remove.isPending,
    confirmRemove: () => {
      if (!removing) return
      const isHandingOver = handsOverFirst(removing, infrastructures)
      remove.mutate(
        { path: { org_id: orgId, machine_id: removing.id } },
        {
          onSuccess: () => {
            toast(
              isHandingOver
                ? {
                    intent: 'success',
                    title: `Handing ${removing.name} over`,
                    description: 'Another manager becomes the main server, then it is removed.',
                  }
                : {
                    intent: 'success',
                    title: `${removing.name} removed`,
                    description: 'Our software is taken off the server.',
                  },
            )
            setRemoving(null)
            if (!isHandingOver) onRemoved?.()
          },
          onError: failed('Could not remove the machine'),
        },
      )
    },
  }
}

export type MachineEdits = ReturnType<typeof useMachineEdits>
