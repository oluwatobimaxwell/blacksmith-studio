import type { ProjectSession } from '@blacksmith/api'
import { AGENT_SESSION_KIND } from '@/api/hooks/project-sessions'
import type { NewChat } from '@/stores'

/** A new code chat on the project, as its draft has it: the id it will be made with, the base branch and apps chosen,
 *  and no branch or pull request yet. */
export function newStudioSession(projectId: string, draft: NewChat): ProjectSession {
  return {
    id: draft.id,
    project: projectId,
    kind: AGENT_SESSION_KIND,
    agent_slug: '',
    title: '',
    branch: '',
    base_branch: draft.base,
    github_pr_number: null,
    github_pr_url: '',
    latest_run: null,
    origin_conversation: null,
    apps: draft.apps,
    created_at: '',
    updated_at: '',
  }
}
