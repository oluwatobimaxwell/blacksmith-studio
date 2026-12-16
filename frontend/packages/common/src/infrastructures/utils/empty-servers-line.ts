/** How an environment with no servers gets some: linking a new one, for the workspace's owners and admins, sharing
 *  those linked already, or asking those who can. */
export function emptyServersLine(name: string, canLink: boolean, canShare: boolean): string {
  if (canLink && canShare) return `Link a new server, or use servers linked already, and ${name} deploys to them.`
  if (canLink) return `Add a server, and ${name} deploys to it.`
  if (canShare) return `Use servers linked already, and ${name} deploys to them.`
  return `Your workspace's owners and admins add the servers ${name} deploys to.`
}
