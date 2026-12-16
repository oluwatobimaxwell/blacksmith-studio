import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { useRenameInfrastructure } from '../../queries/machines'

/** Renaming an infrastructure: the name being typed, then saved. */
export function useInfrastructureRename(orgId: string) {
  const toast = useToast()
  const rename = useRenameInfrastructure(orgId)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)

  return {
    renaming,
    startRename: (infrastructure: { id: string; name: string }) =>
      setRenaming({ id: infrastructure.id, name: infrastructure.name }),
    setName: (name: string) => setRenaming((current) => (current ? { ...current, name } : current)),
    cancelRename: () => setRenaming(null),
    isRenaming: rename.isPending,
    saveRename: () => {
      if (!renaming?.name.trim()) return
      rename.mutate(
        { path: { org_id: orgId, infrastructure_id: renaming.id }, body: { name: renaming.name.trim() } },
        {
          onSuccess: () => setRenaming(null),
          onError: (error) => toast({ intent: 'danger', title: 'Could not rename it', description: error.message }),
        },
      )
    },
  }
}

export type InfrastructureRename = ReturnType<typeof useInfrastructureRename>
