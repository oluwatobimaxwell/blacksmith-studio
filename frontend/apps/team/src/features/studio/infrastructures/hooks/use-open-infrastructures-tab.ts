import { environmentSectionHref } from '@blacksmith/common/infrastructures'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { useInfrastructuresHrefs } from '@/features/infrastructures'
import { useStableCallback } from '@/shared/hooks'
import { useStudioTabOpener } from '../../screen/hooks/use-studio-tab-opener'

/** Opening a codebase chat's Infrastructures tab, on an environment's overview when given one, else where it was
 *  left. None for a ticket's chat, which has no such tab. */
export function useOpenInfrastructuresTab(target: StudioSubject | null) {
  const opener = useStudioTabOpener(target, 'infrastructures')
  const hrefs = useInfrastructuresHrefs()
  const open = useStableCallback((environmentId?: string) =>
    opener?.(
      environmentId ? { infrastructures: environmentSectionHref(hrefs.environment(environmentId), 'overview') } : {},
    ),
  )
  return opener ? open : null
}
