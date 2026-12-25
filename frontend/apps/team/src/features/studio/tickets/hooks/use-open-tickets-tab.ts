import type { StudioSubject } from '../../screen/utils/studio-subject'
import { useStudioTabOpener } from '../../screen/hooks/use-studio-tab-opener'

/** Opening a codebase chat's Tickets tab. None for a ticket's chat, which has no such tab. */
export function useOpenTicketsTab(target: StudioSubject | null) {
  const opener = useStudioTabOpener(target, 'tickets')
  return opener ? () => opener({}) : null
}
