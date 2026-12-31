import type { ProjectSandboxes } from '@blacksmith/api'

/** How many it may still start: the most it may run (the server's limit, or the workspace's allowance when the server
 *  sets none), less those in use. */
export function sandboxOpen(data: ProjectSandboxes): number {
  return Math.max(0, (data.limit ?? data.allowance) - data.in_use)
}

/** How many the workspace may have that this server will not run, as it runs fewer: none when it sets no limit. */
export function sandboxHeld(data: ProjectSandboxes): number {
  return data.limit === null ? 0 : Math.max(0, data.allowance - Math.max(data.limit, data.in_use))
}

const FREEING_WORDS =
  'Freeing a sandbox keeps its work for its chat or ticket, and gives its machine to the turn waiting longest.'

/** Under a list of sandboxes, once: where the limit comes from, and what freeing one does. */
export function sandboxNote(data: ProjectSandboxes | undefined): string {
  return data ? `${sandboxLimitWords(data)} ${FREEING_WORDS}` : FREEING_WORDS
}

/** Where the limit comes from: the server, when it runs fewer than the workspace may have, or the workspace's own. */
export function sandboxLimitWords(data: ProjectSandboxes): string {
  if (data.limit === null) {
    return `A workspace may have ${data.allowance} at once. This server holds no turn back for it, so none waits.`
  }
  if (data.limit < data.allowance) {
    return `This server runs ${data.limit} at once, fewer than the ${data.allowance} a workspace may have.`
  }
  return `A workspace may have ${data.allowance} running at once, shared by all its projects.`
}
