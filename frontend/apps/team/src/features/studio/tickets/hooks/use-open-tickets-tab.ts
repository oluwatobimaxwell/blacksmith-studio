import type { StudioSubject } from '../../screen/utils/studio-subject'
import { useStableCallback } from '@/shared/hooks'
import { useStudioTabOpener } from '../../screen/hooks/use-studio-tab-opener'

/** Opening a codebase chat's Tickets tab, with a ticket open whole in it when given. None for a ticket's chat, which
 *  has no such tab. */
export function useOpenTicketsTab(target: StudioSubject | null) {
  const opener = useStudioTabOpener(target, 'tickets')
  /** The Tickets tab, on `taskId` when given, the full width with the chat folded away when `isChatFolded`. */
  const open = useStableCallback((taskId?: string, isChatFolded = false) =>
    opener?.({ ...(taskId ? { ticket: taskId } : {}), ...(isChatFolded ? { side: 'full' } : {}) }),
  )
  return opener ? open : null
}
