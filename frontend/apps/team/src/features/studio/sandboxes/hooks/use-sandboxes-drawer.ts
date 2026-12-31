import { useMemo, useState } from 'react'
import { type SandboxScope, useProjectSandboxes } from '@/api/hooks/project-sandboxes'
import { machineItems, machinesInUse, noSandboxWords, sandboxEntries, sandboxNote } from '../utils'
import { useSandboxFreeing } from './use-sandbox-freeing'

/** The sandboxes for a chat's drawer, while open: the project's, the workspace's other projects', or all of them, as
 *  the reader picks, each freed through its own project; and how many machines are free or held back. */
export function useSandboxesDrawer(projectId: string, isOpen: boolean) {
  const [scope, setScope] = useState<SandboxScope>('project')
  const list = useProjectSandboxes(projectId, scope, isOpen)
  const freeing = useSandboxFreeing()
  const entries = useMemo(
    () => sandboxEntries(list.data?.sandboxes ?? [], scope !== 'project'),
    [list.data?.sandboxes, scope],
  )

  return {
    ...freeing,
    entries,
    summary: list.data ? machinesInUse(list.data.in_use, list.data.allowance) : '',
    /** The sandboxes listed, then the workspace's machines nothing runs in and those this server holds back, whatever
     *  the scope. */
    items: useMemo(() => machineItems(entries, list.data), [entries, list.data]),
    /** What freeing does, and why any are held back, said once under the list. */
    note: sandboxNote(list.data),
    scope,
    onScope: setScope,
    empty: noSandboxWords(scope, list.data?.in_use ?? 0),
    isLoading: list.isLoading,
  }
}
