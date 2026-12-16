import type { LinkMachineFlow } from '../hooks/use-link-machine-flow'

/** The link dialog's title and line under it: linking a server of its own, or adding one to an infrastructure, and
 *  then the command for it. */
export function linkDialogCopy(link: Pick<LinkMachineFlow, 'command' | 'machine' | 'into'>): {
  title: string
  description: string
} {
  if (link.command) {
    return {
      title: `Link ${link.machine?.name ?? 'the machine'}`,
      description: 'Run this on the server, as root or a user who can use Docker.',
    }
  }
  if (link.into) {
    return {
      title: `Add a server to ${link.into.name}`,
      description:
        `A Linux server with Docker that can reach ${link.into.name}'s first server on ports 2377, 7946 and 4789. ` +
        'Once it joins, deploys there run across both.',
    }
  }
  return {
    title: 'Link a machine',
    description: 'A Linux server with Docker. It connects out to us, so nothing on its network needs opening.',
  }
}
