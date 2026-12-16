import type { Project } from '@blacksmith/api'

/**
 * Whether the project can actually reach GitHub.
 *
 * Both halves are needed and neither is enough: `repo_full_name` says
 * which repository the work belongs to, the installation id says we are
 * allowed to touch it. Cutting a branch or opening a PR fails without
 * either, so every surface that offers those actions asks this first —
 * which is why it lives here rather than being spelled out at each one.
 */
export function isGithubConnected(
  project: Pick<Project, 'repo_full_name' | 'github_installation_id'> | null | undefined,
): boolean {
  return !!project?.repo_full_name && !!project?.github_installation_id
}
