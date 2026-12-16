import { BRAND_NAME } from '@/shared/brand'

export interface GithubNoticeCopy {
  title: string
  description: string
  cta: string
}

const OAUTH_MISSING_PROJECT: GithubNoticeCopy = {
  title: 'Connect your GitHub account',
  description:
    'Standup verification, PR review, and the codebase agent all need a live GitHub connection. Connect to bring them online.',
  cta: 'Connect GitHub',
}

// The user hasn't picked a project yet, so this leads with the account rather than naming project features.
const OAUTH_MISSING_WORKSPACE: GithubNoticeCopy = {
  title: 'Connect your GitHub account',
  description: `${BRAND_NAME} needs a live GitHub connection to open PRs on your behalf, fork starters, and pick existing repos.`,
  cta: 'Connect GitHub',
}

const APP_MISSING: GithubNoticeCopy = {
  title: 'Install the reviewer App',
  description:
    "The reviewer App isn't installed on this project's repo yet. Install it so the reviewer can post reviews on your PRs.",
  cta: 'Install reviewer App',
}

const REPO_MISSING: GithubNoticeCopy = {
  title: 'Link a repo to this project',
  description: "This project doesn't have a repo linked yet. Pick one to wire up verification and PR review.",
  cta: 'Pick a repo',
}

const FALLBACK: GithubNoticeCopy = {
  title: 'GitHub integration needs attention',
  description: 'Open the GitHub settings to see what needs fixing for this project.',
  cta: 'Open settings',
}

/** What to say about GitHub for a status reason, on a project or on the workspace. */
export function githubNoticeCopy(reason: string, isWorkspaceMount: boolean): GithubNoticeCopy {
  if (reason === 'oauth_missing') return isWorkspaceMount ? OAUTH_MISSING_WORKSPACE : OAUTH_MISSING_PROJECT
  if (reason === 'app_missing') return APP_MISSING
  if (reason === 'repo_missing') return REPO_MISSING
  return FALLBACK
}
