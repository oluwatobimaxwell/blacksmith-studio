import type { ProjectSandboxes } from '@blacksmith/api'
import { sandboxStatus } from '@/features/studio/sandboxes'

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
    title: 'Every agent computer is in use',
    description: `${allRunning(data)}, so a new turn waits for one. Free an idle one below, or stop a turn, and its computer goes to the turn waiting longest.`,
  }
}

/** Who is full: this server, when it runs fewer than the workspace may have, or else the workspace's own. */
function allRunning(data: ProjectSandboxes): string {
  const { limit, allowance } = data
  if (limit !== null && limit < allowance) {
    return limit === 1
      ? 'This server runs one agent computer and it is running'
      : `This server runs ${limit} at once and all are running`
  }
  return limit === 1
    ? "This workspace's one agent computer is running"
    : `All ${limit} of this workspace's agent computers are running`
}
