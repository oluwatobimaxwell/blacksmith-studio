import { useProjectSandboxes } from '@/api/hooks/project-sandboxes'
import { machinesInUse, machinesInUseShort } from '../utils'

/** How many of the workspace's machines are in use, read through the project so any member may see it, and read again
 *  as the workspace says one changed: in short, in full, and whether none is left. '' until read. */
export function useSandboxesInUse(projectId: string) {
  const { data } = useProjectSandboxes(projectId, 'project', true)
  return {
    short: data ? machinesInUseShort(data.in_use, data.allowance) : '',
    said: data ? machinesInUse(data.in_use, data.allowance) : '',
    isFull: data?.is_full ?? false,
  }
}
