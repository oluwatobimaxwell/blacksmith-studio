import { useMemo } from 'react'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useWorkspaceSandboxes } from '@/api/hooks/project-sandboxes'
import { machineItems, sandboxEntries, sandboxNote, useSandboxFreeing } from '@/features/studio/sandboxes'
import { sandboxHeadline } from '@/features/studio/sandboxes'
import { fullWords, MACHINE_VIEW_KEY, sandboxCounts, type MachineView } from '../utils'

/** The workspace's sandboxes for its settings: how full they are, whether a new turn would wait, and each one, freed
 *  through its own project, as a grid or a list. */
export function useSandboxesSection(workspaceId: string) {
  const list = useWorkspaceSandboxes(workspaceId)
  const freeing = useSandboxFreeing()
  const data = list.data
  const [view, setView] = useLocalStorage<MachineView>(MACHINE_VIEW_KEY, 'grid')
  const entries = useMemo(() => sandboxEntries(data?.sandboxes ?? [], true), [data?.sandboxes])
  return {
    ...freeing,
    isLoading: list.isLoading,
    /** Its machines as a grid or a list, as the reader last left it. */
    view,
    onView: setView,
    items: useMemo(() => machineItems(entries, data), [entries, data]),
    usage: data
      ? {
          ...sandboxHeadline(data),
          counts: sandboxCounts(data),
          note: sandboxNote(data),
          isFull: data.is_full,
          allowance: data.allowance,
        }
      : null,
    full: data?.is_full ? fullWords(data) : null,
  }
}
