import { useState } from 'react'
import type { Machine } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useAddServer, useLinkMachine, useMachineCommand } from '../../queries/machines'

/**
 * Linking a machine: name it, then the one command to run on it, shown until the machine connects. The list is read
 * again every few seconds, so the dialog sees the machine come online by itself. A machine still waiting can be given
 * a fresh command, the one before it then no longer working. Linked for a project, it is that project's own; opened
 * for an infrastructure, it is another server of it. Each command made stays at hand for its machine after the dialog
 * closes, for a page to show it in place. `onLinked`: told of each machine linked on its own, not added to one.
 */
export function useLinkMachineFlow(
  orgId: string,
  machines: readonly Machine[],
  projectId?: string,
  onLinked?: (machine: Machine) => void,
) {
  const toast = useToast()
  const link = useLinkMachine(orgId)
  const add = useAddServer(orgId)
  const renew = useMachineCommand(orgId)
  const [isOpen, setIsOpen] = useState(false)
  const [into, setInto] = useState<{ id: string; name: string } | null>(null)
  const [name, setName] = useState('')
  const [shown, setShown] = useState<{ machineId: string; command: string } | null>(null)
  const [made, setMade] = useState<Record<string, string>>({})
  const failed = (error: Error) =>
    toast({ intent: 'danger', title: 'Could not link the machine', description: error.message })

  const keep = (machineId: string, command: string, open: boolean) => {
    setMade((before) => ({ ...before, [machineId]: command }))
    setShown({ machineId, command })
    if (open) setIsOpen(true)
  }
  const renewFor = (machine: Machine, open: boolean) =>
    renew.mutate(
      { path: { org_id: orgId, machine_id: machine.id } },
      { onSuccess: (made) => keep(machine.id, made.command, open), onError: failed },
    )

  const close = () => {
    setIsOpen(false)
    setName('')
    setShown(null)
    setInto(null)
  }
  const whenMade = {
    onSuccess: (made: { machine: Machine; command: string }) => keep(made.machine.id, made.command, false),
    onError: failed,
  }
  return {
    isOpen,
    open: () => setIsOpen(true),
    /** Adding another server to `infrastructure`, rather than linking one of its own. */
    openInto: (infrastructure: { id: string; name: string }) => {
      setInto({ id: infrastructure.id, name: infrastructure.name })
      setIsOpen(true)
    },
    /** The infrastructure a server is being added to, if any. */
    into,
    close,
    name,
    setName,
    canCreate: name.trim().length > 0 && !link.isPending && !add.isPending,
    isCreating: link.isPending || add.isPending,
    create: () =>
      into
        ? add.mutate({ path: { org_id: orgId, infrastructure_id: into.id }, body: { name: name.trim() } }, whenMade)
        : link.mutate(
            { path: { org_id: orgId }, body: { name: name.trim(), ...(projectId ? { project: projectId } : {}) } },
            {
              ...whenMade,
              onSuccess: (made) => {
                whenMade.onSuccess(made)
                onLinked?.(made.machine)
              },
            },
          ),
    /** The command to run, once there is one. */
    command: shown?.command ?? null,
    /** The machine being linked, as the list last read it: it turns online when the command has run. */
    machine: machines.find((each) => each.id === shown?.machineId) ?? null,
    /** A fresh command for a machine still waiting, shown in the same dialog. */
    showCommandFor: (machine: Machine) => renewFor(machine, true),
    /** A fresh command for a machine still waiting, kept for the page to show in place. */
    makeCommandFor: (machine: Machine) => renewFor(machine, false),
    isMakingCommand: renew.isPending,
    /** The last command made for a machine here, if any. */
    commandFor: (machineId: string): string | null => made[machineId] ?? null,
  }
}

export type LinkMachineFlow = ReturnType<typeof useLinkMachineFlow>
