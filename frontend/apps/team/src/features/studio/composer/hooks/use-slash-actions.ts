import { useStableCallback } from '@/shared/hooks'
import { useQuickActionsRequest } from './use-quick-actions-request'

/** The chat is already on screen when its own box asks. */
const NOTHING_TO_SHOW = () => {}

/** A slash typed at the start of the box opens the quick actions, the box giving the slash up to the menu's search; a
 *  slash command with words after it is a message, and stays one. */
export function useSlashActions(setDraft: (draft: string) => void, send: (command: string) => void) {
  const request = useQuickActionsRequest(NOTHING_TO_SHOW, send)
  const onSlashCommand = useStableCallback((query: string | null) => {
    if (query === null || /\s/.test(query)) return
    setDraft('')
    request.open(query)
  })
  return { request, onSlashCommand }
}
