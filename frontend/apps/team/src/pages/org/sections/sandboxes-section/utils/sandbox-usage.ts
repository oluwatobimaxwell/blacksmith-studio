import type { ProjectSandboxes } from '@blacksmith/api'
import { sandboxOpen, sandboxStatus } from '@/features/studio/sandboxes'

/** The figure the page leads with: how many are in use against the most the workspace may have, and how many can
 *  still start here. */
export function sandboxHeadline(data: ProjectSandboxes): { figure: string; aside: string } {
  const free = sandboxOpen(data)
  return {
    figure: `${data.in_use} of ${Math.max(data.allowance, data.in_use)} in use`,
    aside: free === 0 ? 'None free' : `${free} free`,
  }
}

/** What the running ones are doing: "2 working · 1 idle · 1 starting", leaving out a count of none; when none runs,
 *  what starts one. */
export function sandboxCounts(data: ProjectSandboxes): string {
  const statuses = data.sandboxes.map(sandboxStatus)
  const doing = (['working', 'idle', 'starting'] as const)
    .map((status) => [statuses.filter((each) => each === status).length, status] as const)
    .filter(([count]) => count > 0)
    .map(([count, status]) => `${count} ${status}`)
  return doing.length ? doing.join(' · ') : 'None running. One starts when an agent takes a turn in a chat or a ticket.'
}

/** The warning while every sandbox it may have is in use. */
export function fullWords(data: ProjectSandboxes): { title: string; description: string } {
  return {
    title: 'Every sandbox is in use',
    description: `${allRunning(data)}, so a new turn waits for one. Free an idle one below, or stop a turn, and its machine goes to the turn waiting longest.`,
  }
}

/** Who is full: this server, when it runs fewer than the workspace may have, or else the workspace's own. */
function allRunning(data: ProjectSandboxes): string {
  const { limit, allowance } = data
  if (limit !== null && limit < allowance) {
    return limit === 1
      ? 'This server runs one sandbox and it is running'
      : `This server runs ${limit} at once and all are running`
  }
  return limit === 1
    ? "This workspace's one sandbox is running"
    : `All ${limit} of this workspace's sandboxes are running`
}
