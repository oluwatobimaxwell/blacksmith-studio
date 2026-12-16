import { useParams } from 'react-router-dom'
import { buildPath, Path } from '@/router/paths'
import { useDefaultWorkspaceId } from '@blacksmith/common/hooks'
import { useOrgCapabilities } from '@/api/hooks/organizations'

export interface CreateProject {
  /** Whether starting a project is something this reader can do. A
   *  member on somebody else's roster is waiting to be added, and a
   *  CTA would send them at a page that refuses them. */
  canCreate: boolean
  /** Until their capabilities are known, `canCreate` is false. */
  isLoading: boolean
  /** Where that happens; empty until the workspace is known. */
  setupPath: string
}

/**
 * Whether this person can start a project, and where.
 *
 * The question behind every "you need a project" dead end, and the two
 * halves come back together on purpose: a caller that resolved the
 * permission and not the destination shows a live button that
 * navigates to the literal string `/:workspaceId/setup`.
 *
 * The workspace is the URL's when there is one and the caller's
 * default otherwise. That fallback is the whole reason this reads
 * `useParams` rather than a workspace the caller passes in — both
 * surfaces that ask are mounted above the workspace routes
 * (`/learning/...`), so a params-only
 * answer is "no" on every one of them and the CTA never renders.
 *
 * Decided by the workspace's `can_add_projects` capability, the same
 * one the server checks.
 */
export function useCreateProject(): CreateProject {
  const { workspaceId: fromUrl } = useParams<{ workspaceId: string }>()
  const fallback = useDefaultWorkspaceId()
  const workspaceId = fromUrl || fallback
  const caps = useOrgCapabilities(workspaceId || undefined)

  return {
    canCreate: caps.can('can_add_projects'),
    isLoading: caps.isLoading,
    setupPath: workspaceId ? buildPath(Path.Setup, { workspaceId }) : '',
  }
}
