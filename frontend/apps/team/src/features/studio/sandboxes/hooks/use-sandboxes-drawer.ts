import { useMemo, useState } from 'react'
import { type SandboxScope, useProjectSandboxes } from '@/api/hooks/project-sandboxes'
import { busyItems, deskComputers, noSandboxWords, sandboxEntries, sandboxHeadline, sandboxNote } from '../utils'
import { useSandboxFreeing } from './use-sandbox-freeing'

/** The agent computers for the drawer, while open: every one of the workspace's on its desk, then those at work in
 *  the project, the workspace's other projects, or all of them, as the reader picks, each freed through its own
 *  project. */
export function useSandboxesDrawer(projectId: string, isOpen: boolean, isWaiting: boolean) {
  const [scope, setScope] = useState<SandboxScope>('project')
  const list = useProjectSandboxes(projectId, scope, isOpen)
  const workspace = useProjectSandboxes(projectId, 'workspace', isOpen)
  const freeing = useSandboxFreeing()
  const entries = useMemo(
    () => sandboxEntries(list.data?.sandboxes ?? [], scope !== 'project'),
    [list.data?.sandboxes, scope],
  )

  return {
    ...freeing,
    entries,
    /** Every agent computer the workspace may have, and how many are in use; null until read. */
    desk: useMemo(
      () =>
        workspace.data ? { computers: deskComputers(workspace.data), headline: sandboxHeadline(workspace.data) } : null,
      [workspace.data],
    ),
    /** Those at work in the scope picked: the desk shows the free and held ones. */
    items: useMemo(() => busyItems(entries), [entries]),
    /** What freeing does, and why any are held back, said once under the list. */
    note: sandboxNote(list.data),
    scope,
    onScope: setScope,
    empty: noSandboxWords(scope, list.data?.in_use ?? 0, isWaiting),
    isLoading: list.isLoading,
  }
}
