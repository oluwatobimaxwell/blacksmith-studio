import type { SessionTicket } from '@blacksmith/api'
import { environmentLinks } from './environment-links'

/** The chat's tickets that went out in a pull request of their own, by the branch it is opened from: those on the
 *  chat's own branch, and each other branch, opening on GitHub, with its tickets. */
export function ticketBranches(
  chatBranch: string,
  repoName: string | undefined,
  tickets: readonly SessionTicket[] = [],
) {
  const own: SessionTicket[] = []
  const others = new Map<string, SessionTicket[]>()
  for (const ticket of tickets) {
    if (!ticket.pr_number) continue
    const name = ticket.pr_branch || chatBranch
    if (name === chatBranch) own.push(ticket)
    else others.set(name, [...(others.get(name) ?? []), ticket])
  }
  return {
    own,
    others: [...others].map(([name, onIt]) => ({
      branch: environmentLinks({ branch: name, repoName }).branch,
      tickets: onIt,
    })),
  }
}

export type ChatBranches = ReturnType<typeof ticketBranches>
