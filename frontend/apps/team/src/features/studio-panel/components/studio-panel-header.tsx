import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { PlainChatHeader } from './plain-chat-header'
import { PlainChatHistoryHeader } from './plain-chat-history-header'

/** The panel's header: the chat's, or its history's while that is open. */
export function StudioPanelHeader({ panel }: { panel: PlainChatPanel }) {
  return panel.history.isOpen ? <PlainChatHistoryHeader panel={panel} /> : <PlainChatHeader panel={panel} />
}
