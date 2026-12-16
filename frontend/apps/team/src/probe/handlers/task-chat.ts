import { http, HttpResponse } from 'msw'
import { TICKET_CHATS } from '../ledger/chats'
import { LEDGER } from '../ledger/ids'
import { activeScene } from '../scenes'
import { chatEndpoints } from './chat-endpoints'

/** A ticket's chat: the scene's, while one plays, else its usual one. */
const chatOf = (id: string) => activeScene()?.chats?.[id] ?? TICKET_CHATS[id]

const NOT_STARTED = { chat_id: null, owner: null, mine: false, can_write: false, can_start: false, chats: [] }

/** A ticket's chat with its teammate, for the tickets whose chats have begun; every other is not started. */
export const ledgerTaskChatHandlers = [
  http.get(`${LEDGER.apiUrl}/api/tasks/:id/chat/`, ({ params }) =>
    HttpResponse.json(chatOf(String(params.id))?.state ?? NOT_STARTED),
  ),
  ...chatEndpoints('/api/tasks/:id', chatOf),
]
