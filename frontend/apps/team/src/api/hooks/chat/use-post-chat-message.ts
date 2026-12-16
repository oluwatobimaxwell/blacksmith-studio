import { useApiMutation, type TaskMessage } from '@blacksmith/api'
import type { ChatView } from '@blacksmith/common/chat-view'
import type { Callbacks } from '@blacksmith/common/utils'
import type { ChatTarget } from './chat-target'
import { chatEndpoints, type ChatMessageBody } from './chat-endpoints'

interface Message {
  body: string
  /** Files already uploaded for the chat, sent with it. */
  uploadIds?: string[]
  /** Design notes it passes on, whose pictures go with it. A ticket's chat only. */
  designNoteIds?: string[]
  /** The page it is sent from. A project session's chat only. */
  view?: ChatView
}

/** Say something to the chat's teammate: it reaches the running session, or starts the next. */
export function usePostChatMessage(target: ChatTarget) {
  const api = chatEndpoints(target)
  const mutation = useApiMutation({
    mutationFn: (body: ChatMessageBody) => api.post(body),
    invalidateKeys: api.invalidates,
  })
  return {
    isPending: mutation.isPending,
    send: ({ body, uploadIds = [], designNoteIds = [], view }: Message, callbacks?: Callbacks<TaskMessage>) =>
      mutation.mutate({ body, upload_ids: uploadIds, design_note_ids: designNoteIds, view }, callbacks),
  }
}
