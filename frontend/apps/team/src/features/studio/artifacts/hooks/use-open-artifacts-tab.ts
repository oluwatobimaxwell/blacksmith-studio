import type { StudioSubject } from '../../screen/utils/studio-subject'
import { useStableCallback } from '@/shared/hooks'
import { useStudioTabOpener } from '../../screen/hooks/use-studio-tab-opener'

/** Opening a codebase chat's Artifacts tab on an artifact, by its key, open whole in it. None for a ticket's chat,
 *  which has no such tab. */
export function useOpenArtifactsTab(target: StudioSubject | null) {
  const opener = useStudioTabOpener(target, 'artifacts')
  const open = useStableCallback((key: string) => opener?.({ artifact: key }))
  return opener ? open : null
}
