import { useEffect, useState } from 'react'
import type { ComposerSendPayload } from '@blacksmith/ui-kit'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useMakeNewPlainChat } from '@/api/hooks/project-chats'
import { useStableCallback } from '@/shared/hooks'

type Send = (payload: ComposerSendPayload) => Promise<void>

/** Sending to a plain chat, a new one made first by its first message, which goes once it is: the thread can send
 *  only to a chat that is made. */
export function useSendMakingChat(projectId: string, chatId: string, isMade: boolean, send: Send): Send {
  const make = useMakeNewPlainChat(projectId)
  const failed = useFailureToast()
  const [waiting, setWaiting] = useState<ComposerSendPayload | null>(null)
  useEffect(() => {
    if (!isMade || !waiting) return
    setWaiting(null)
    void send(waiting)
  }, [isMade, waiting, send])
  return useStableCallback(async (payload: ComposerSendPayload) => {
    if (isMade) return send(payload)
    setWaiting(payload)
    make(chatId, {
      onError: (error) => {
        setWaiting(null)
        failed("Couldn't start the chat")(error)
      },
    })
  })
}
