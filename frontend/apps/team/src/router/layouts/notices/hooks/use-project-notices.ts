import { useBannerDismissal } from '@blacksmith/common/banners'
import { useCodeSandboxNotice } from './use-code-sandbox-notice'
import { useGithubNotice } from './use-github-notice'
import { useWorkingNotice } from './use-working-notice'

/** The project's notices, read once for its bar: what needs fixing (GitHub, the Code Sandbox) and who is working.
 *  The bar gives its middle to them while any is showing. A dismissed GitHub notice stays away for the session. */
export function useProjectNotices(projectId: string) {
  const githubNotice = useGithubNotice(projectId)
  const { isDismissed, dismiss } = useBannerDismissal(githubNotice?.dismissKey ?? null)
  const github = githubNotice && !isDismissed ? { ...githubNotice, dismiss } : null
  const codeSandbox = useCodeSandboxNotice(projectId)
  const working = useWorkingNotice()
  return { github, codeSandbox, working, hasAny: Boolean(github || codeSandbox || working) }
}

export type ProjectNoticesState = ReturnType<typeof useProjectNotices>
