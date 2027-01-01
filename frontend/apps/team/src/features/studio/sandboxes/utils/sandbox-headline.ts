import type { ProjectSandboxes } from '@blacksmith/api'
import { sandboxOpen } from './sandbox-room'

/** The figure the workspace's agent computers lead with: how many are in use against the most it may have, and how
 *  many can still start here. */
export function sandboxHeadline(data: ProjectSandboxes): { figure: string; aside: string } {
  const free = sandboxOpen(data)
  return {
    figure: `${data.in_use} of ${Math.max(data.allowance, data.in_use)} in use`,
    aside: free === 0 ? 'None free' : `${free} free`,
  }
}
