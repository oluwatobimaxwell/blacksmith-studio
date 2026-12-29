import { useStudioHistory } from '@/stores'
import { useAddressIntoStudio } from './use-address-into-studio'

/** The studio's address and the shown chat kept as one: how an address says to show the chat is read in first, then
 *  each new place in the chat is a history entry. Whether the address is still being put back.
 *
 *  The history waits for that: its own entry would take the move's place, and the page would stay blank. */
export function useStudioAddress(sessionId: string, shownChatId: string): boolean {
  const isArriving = useAddressIntoStudio(sessionId)
  useStudioHistory(isArriving ? '' : shownChatId)
  return isArriving
}
