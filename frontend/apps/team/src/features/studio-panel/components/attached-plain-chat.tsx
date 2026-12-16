import type { ComponentProps } from 'react'
import { LoadedPlainChat } from './loaded-plain-chat'
import { PlainChatProviders } from './plain-chat-providers'

/** A plain chat with what was dropped or picked for it waiting above its box, each message saying the page it is sent
 *  from, and what was sent to it from beside it going out. */
export function AttachedPlainChat(props: ComponentProps<typeof LoadedPlainChat>) {
  return (
    <PlainChatProviders>
      <LoadedPlainChat key={props.chatId} {...props} />
    </PlainChatProviders>
  )
}
