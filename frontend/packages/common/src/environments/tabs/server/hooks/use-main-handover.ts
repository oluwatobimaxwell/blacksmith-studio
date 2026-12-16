import { useState } from 'react'
import type { Infrastructure, Machine } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useMakeMain } from '../../../../queries/machines'

/** Making another manager of an infrastructure its main server, once confirmed: what is pinned to the main is copied
 *  there and its addresses follow. Only one at a time. */
export function useMainHandover(workspaceId: string, infrastructure: Infrastructure | null) {
  const toast = useToast()
  const make = useMakeMain(workspaceId)
  const [picked, setPicked] = useState<Machine | null>(null)

  return {
    picked,
    /** Whether a server can become the main now: a manager, not the main, while nothing is moving. */
    canMake: (node: Machine | null): node is Machine =>
      !!node &&
      !!infrastructure &&
      node.role === 'manager' &&
      node.id !== infrastructure.main &&
      !infrastructure.handing_to,
    ask: setPicked,
    cancel: () => setPicked(null),
    isPending: make.isPending,
    confirm: () => {
      if (!picked || !infrastructure) return
      make.mutate(
        { path: { org_id: workspaceId, infrastructure_id: infrastructure.id }, body: { machine: picked.id } },
        {
          onSuccess: () => {
            toast({
              intent: 'success',
              title: `Moving to ${picked.name}`,
              description: 'Services with data stop while they are copied there.',
            })
            setPicked(null)
          },
          onError: (error) =>
            toast({ intent: 'danger', title: 'Could not change the main server', description: error.message }),
        },
      )
    },
  }
}

export type MainHandoverModel = ReturnType<typeof useMainHandover>
