import pluralize from 'pluralize'
import type { OpenPullRequest } from './open-pull-requests'

/** The sprint's pull requests in a heading and a line: how many are open, what waits for review and what is ready. */
export function pullRequestSummary(pullRequests: OpenPullRequest[]): { title: string; line: string } {
  const count = (state: OpenPullRequest['state']) => pullRequests.filter((pr) => pr.state === state).length
  const ready = count('approved')
  const waiting = count('review')
  const changes = count('changes')
  const parts = [
    ready ? `${ready} ready to merge` : 'none ready to merge',
    waiting ? `${waiting} waiting for review` : null,
    changes ? `${changes} sent back for changes` : null,
  ].filter(Boolean)
  const line = parts.join(' · ')
  return {
    title: pluralize('open pull request', pullRequests.length, true),
    line: line.charAt(0).toUpperCase() + line.slice(1),
  }
}
