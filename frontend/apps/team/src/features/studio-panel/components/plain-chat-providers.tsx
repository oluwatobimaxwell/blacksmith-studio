import type { ReactNode } from 'react'
import { MessageViewContext, useChatView } from '@blacksmith/common/chat-view'
import { MessageDocIdContext } from '@blacksmith/common/docs-screen'
import { artifactIdOf } from '@/features/studio/artifacts/utils/artifact-key'

/** Around a plain chat: each message it sends says the page it is sent from, and its artifact cards know an
 *  artifact's id. */
export function PlainChatProviders({ children }: { children: ReactNode }) {
  return (
    <MessageViewContext.Provider value={useChatView()}>
      <MessageDocIdContext.Provider value={artifactIdOf}>{children}</MessageDocIdContext.Provider>
    </MessageViewContext.Provider>
  )
}
