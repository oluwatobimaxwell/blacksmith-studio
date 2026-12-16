import { DeploymentStateEnum, FrameEnum, type Environment, type TestEnvironment } from '@blacksmith/api'

/** The site the Design page shows: the branch's own feature environment, or the project's test environment. */
export interface DesignSite {
  url: string
  /** The site sends headers that keep it out of frames. */
  isRefused: boolean
}

/** How the work's branch stands on its feature environment: the address it is live at, and whether its newest deploy
 *  failed with nothing live. */
export interface BranchSite {
  url: string
  isFailed: boolean
}

export function branchSiteOf(feature: Environment | null): BranchSite {
  if (!feature || feature.taken_down_at) return { url: '', isFailed: false }
  const url = feature.live?.url ?? ''
  return { url, isFailed: !url && feature.latest?.state === DeploymentStateEnum.FAILED }
}

/** Work is looked at on its branch's own feature environment once it is live there, where its change is. A ticket is
 *  looked at nowhere else: staging would show work without it. Other work, such as a chat's, is looked at on the
 *  project's test environment until then. None until there is one. */
export function designSite(isTicket: boolean, branchUrl: string, staging: TestEnvironment | null): DesignSite | null {
  if (branchUrl) return { url: branchUrl, isRefused: false }
  if (isTicket) return null
  return staging?.url ? { url: staging.url, isRefused: staging.frame === FrameEnum.REFUSED } : null
}
