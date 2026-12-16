import type { Task, TaskPullRequest } from '@blacksmith/api'

/** A ticket's pull request as GitHub would describe it, or none when the ticket has not opened one. */
export function ticketPullRequest(ticket: Task): TaskPullRequest | null {
  if (!ticket.github_pr_number) return null
  const merged = ticket.pull_request_status === 'merged'
  return {
    number: ticket.github_pr_number,
    url: ticket.github_pr_url,
    title: ticket.title,
    state: merged ? 'closed' : 'open',
    merged,
    draft: false,
    head_ref: ticket.github_branch,
    base_ref: 'main',
    merged_at: ticket.completed_at,
    updated_at: ticket.updated_at,
  }
}
