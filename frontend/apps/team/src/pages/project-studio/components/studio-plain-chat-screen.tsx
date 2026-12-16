import type { ComponentProps } from 'react'
import { PlainChatProviders } from '@/features/studio-panel'
import { StudioPlainChatBody } from './studio-plain-chat-body'

/** A plain chat in the studio, each message it sends saying the page it is sent from. */
export function StudioPlainChatScreen(props: ComponentProps<typeof StudioPlainChatBody>) {
  return (
    <PlainChatProviders>
      <StudioPlainChatBody {...props} />
    </PlainChatProviders>
  )
}
