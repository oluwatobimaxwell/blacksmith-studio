import type { ToolCardView } from '@blacksmith/common/tool-cards'
import type { GoToStudio } from '../hooks/use-go-to-studio'
import type { PlainChatAttached } from '../hooks/use-plain-chat-attached'
import { usePlainChatView } from '../hooks/use-plain-chat-view'
import { PlainChatThread } from './plain-chat-thread'

interface Props {
  projectId: string
  chatId: string
  starters: readonly string[]
  cardViews?: Readonly<Record<string, ToolCardView>>
  studio: GoToStudio
  attached: PlainChatAttached
}

/** A plain chat where it has no room beside it for the steps it took, as in the agent's panel. */
export function LoadedPlainChat(props: Props) {
  return <PlainChatThread chat={usePlainChatView(props)} attached={props.attached} />
}
