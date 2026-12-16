import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { FixTab } from '@/features/security/utils'
import { useStableCallback } from '@/shared/hooks'
import { useStudioTabOpener } from '../../screen/hooks/use-studio-tab-opener'

/** Opening a codebase chat's Security tab on a threat, open whole in it, from the list asked for when it is no longer
 *  one to fix. None for a ticket's chat, which has no such tab. */
export function useOpenSecurityTab(target: StudioSubject | null) {
  const opener = useStudioTabOpener(target, 'security')
  const open = useStableCallback((key: string, list?: FixTab) =>
    opener?.({ threat: key, ...(list && { security: list }) }),
  )
  return opener ? open : null
}
