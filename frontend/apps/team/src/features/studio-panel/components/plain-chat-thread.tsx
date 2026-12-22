import type { ReactNode } from 'react'
import { ChatSurface } from '@/features/studio/conversation/components/chat-surface'
import { ChatToolsContext } from '@/features/studio/conversation/components/chat-tools-context'
import { EmptyConversation } from '@/features/studio/conversation/components/empty/empty-conversation'
import type { PanelSelection } from '@/features/studio/side-panel/hooks/use-side-panel'
import type { PlainChatAttached } from '../hooks/use-plain-chat-attached'
import type { PlainChatView } from '../hooks/use-plain-chat-view'
import { PLAIN_CHAT_INTRO } from '../utils/plain-chat-intro'
import { PlainChatComposer } from './plain-chat-composer'

interface Props {
  chat: PlainChatView
  attached: PlainChatAttached
  /** The step picked in it, opened beside it; none where there is no room beside it. */
  selectedId?: string | null
  onSelect?: (selection: PanelSelection) => void
  /** Under the empty chat, things to start from. */
  emptyBelow?: ReactNode
}

const NO_SELECT = () => {}

/** A plain chat on the studio's chat surface: its turns and messages drawn as a code chat's, its own box under them. */
export function PlainChatThread({ chat, attached, selectedId = null, onSelect = NO_SELECT, emptyBelow }: Props) {
  const composer = <PlainChatComposer composer={chat.composer} attached={attached} />
  return (
    <ChatToolsContext.Provider value={chat.tools}>
      <ChatSurface
        items={chat.items}
        isLoading={chat.isLoading}
        cast={chat.cast}
        currentUserId={chat.currentUserId}
        prUrl={null}
        waiting={null}
        selectedId={selectedId}
        onSelect={onSelect}
        outbox={chat.outbox}
        onResend={chat.composer.isDisabled ? null : chat.resend}
        older={chat.older}
        composer={composer}
        empty={
          <EmptyConversation
            intro={PLAIN_CHAT_INTRO}
            starters={chat.starterPrompts}
            hasSkills={false}
            teammate={chat.cast.teammate}
            composer={composer}
            onStart={chat.composer.isDisabled ? undefined : chat.composer.setDraft}
            below={emptyBelow}
          />
        }
      />
    </ChatToolsContext.Provider>
  )
}
