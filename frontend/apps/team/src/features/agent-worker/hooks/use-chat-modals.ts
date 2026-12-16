import { useStateParams } from '@blacksmith/common/hooks'

/** Whether a chat's history and its branch's changes are open, each a modal kept in the URL, so a link opens it and
 *  closing it clears it. */
export function useChatModals() {
  const [modals, setModals] = useStateParams({ chatHistory: '', chatChanges: '' })
  return {
    isHistoryOpen: modals.chatHistory === '1',
    openHistory: () => setModals({ chatHistory: '1' }),
    closeHistory: () => setModals({ chatHistory: undefined }),
    isChangesOpen: modals.chatChanges === '1',
    openChanges: () => setModals({ chatChanges: '1' }),
    closeChanges: () => setModals({ chatChanges: undefined }),
  }
}
