import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CHAT_PARAM } from '../utils/panel-keys'

/** A page reached by a link naming one of its chats, as a chat history's does: the panel opens on that chat. */
export function useOpenNamedChat(view: { open: () => void }) {
  const [params] = useSearchParams()
  const named = params.get(CHAT_PARAM)
  // Once, as the page opens: the person may close the panel afterwards with the chat still in the URL.
  useEffect(() => {
    if (named) view.open()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
