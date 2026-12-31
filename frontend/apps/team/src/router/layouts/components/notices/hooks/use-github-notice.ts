import { useGithubStatus } from '@/api/hooks/github'
import { useProject } from '@/api/hooks/projects'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { githubNoticeCopy } from '../utils'

/**
 * What to say when the caller's GitHub integration is incomplete, where to fix it, and the occasion a dismissal is
 * remembered under; null while loading and when everything is connected.
 *
 * With a project it covers `oauth_missing`, `app_missing` and `repo_missing`. Without one (the workspace's pages) only
 * `oauth_missing`, since the App and the repo need a project to reason about. Read from local state only, so a GitHub
 * outage never lights it on a connection that was healthy.
 */
export function useGithubNotice(projectId?: string) {
  const p = useBuildPath()
  const { data: project } = useProject(projectId)
  const status = useGithubStatus(projectId, { project })

  if (status.isLoading || !status.raw || status.isConnected) return null
  const isWorkspaceMount = !projectId
  if (isWorkspaceMount && status.reason !== 'oauth_missing') return null

  return {
    copy: githubNoticeCopy(status.reason, isWorkspaceMount),
    target:
      status.reason === 'oauth_missing' ? p.build(Path.SettingsIntegrations) : p.build(Path.ProjectSettingsGithub),
    // Keyed on the reason, so reconnecting and then hitting a different problem is a new notice rather than silence.
    dismissKey: `github:${projectId ?? 'workspace'}:${status.reason}`,
  }
}
