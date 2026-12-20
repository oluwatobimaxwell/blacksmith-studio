import type { ProjectSession } from '@blacksmith/api'
import { LEDGER } from '../ids'

interface SessionSpec {
  id: string
  kind: ProjectSession['kind']
  agent: string
  title: string
  branch: string
  pr: number | null
  updatedAt: string
}

/** One of Amara's chats with a teammate outside any ticket. */
export function projectSession({ id, kind, agent, title, branch, pr, updatedAt }: SessionSpec): ProjectSession {
  return {
    id,
    project: LEDGER.projectId,
    kind,
    agent_slug: agent,
    title,
    branch,
    base_branch: '',
    github_pr_number: pr,
    github_pr_url: pr ? `https://github.com/ledger-team/ledger/pull/${pr}` : '',
    latest_run: null,
    origin_conversation: null,
    apps: [],
    created_at: '2026-12-01T10:00:00Z',
    updated_at: updatedAt,
  }
}
