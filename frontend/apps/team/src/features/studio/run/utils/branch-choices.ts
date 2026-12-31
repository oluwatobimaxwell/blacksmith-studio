import { ticketBranch, type StudioBranch } from '../../utils/studio-branch'
import type { ChatBranches } from './ticket-branches'

/** One branch the chat's Code and Changes can show: its name, and how it is read. */
export interface BranchChoice {
  name: string
  work: StudioBranch
}

/** The branches a chat works on: its own first, then each one its tickets went out on, read through its first ticket. */
export function branchChoices(work: StudioBranch, branches: ChatBranches): BranchChoice[] {
  return [
    { name: work.branch, work },
    ...branches.others.flatMap((other) => {
      const ticket = other.tickets[0]
      return ticket
        ? [
            {
              name: other.branch.name,
              work: ticketBranch({
                id: ticket.task_id,
                github_branch: other.branch.name,
                github_pr_number: ticket.pr_number,
              }),
            },
          ]
        : []
    }),
  ]
}

/** How a branch picked is kept with the chat's view: '' for the chat's own. */
export function branchKey(name: string, own: string): string {
  return name === own ? '' : name
}
