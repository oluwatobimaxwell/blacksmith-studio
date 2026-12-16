import { useMatches } from 'react-router-dom'
import { deepestChatView } from './deepest-chat-view'

/** The page the person is on, as the deepest route that says which page it is names it. */
export function useChatView() {
  return deepestChatView(useMatches())
}
