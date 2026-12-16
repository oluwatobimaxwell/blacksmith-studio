import { Flex, SplitScreen, Toolbar } from '@blacksmith/ui-kit'
import { ConversationPane, DetailPane, LiveConversation, ScreenChrome } from './components'
import { ConversationScreenProvider } from './context'
import { useCanvasRenderer, useCodeReadingRenderer, useConversationScreen } from './hooks'
import { useMessageFooter } from './message-footer'
import type { ConversationScreenProps } from './types'

/**
 * High-level conversation surface. Owns the data lifecycle (find-or-create
 * + message thread + optimistic sends) so consumers only configure the
 * screen — participants, chrome, empty state, detail panel.
 *
 * Slots rendered under this component can read live thread state via
 * `useConversationScreenContext()` (see `./context`).
 */
export function ConversationScreen(props: ConversationScreenProps) {
  const { actions, onClose, isDetailOpen = false, detailWidth, persistDetailWidthKey } = props

  const screen = useConversationScreen(props)
  const { renderToolUse, canvasModal } = useCanvasRenderer(useCodeReadingRenderer(props.renderToolUse), screen.send)
  const { renderMessageFooter, isAnswering } = useMessageFooter(screen.thread.allMessages)

  return (
    <ConversationScreenProvider
      value={{
        conversationId: screen.conversationId,
        isBootstrapping: screen.isBootstrapping,
        isLoadingMessages: screen.thread.isLoadingMessages,
        isSending: screen.thread.isSending,
        messages: screen.thread.allMessages,
        send: screen.send,
        thread: screen.thread,
      }}
    >
      <Flex direction="column" h="full">
        <SplitScreen
          isOpen={isDetailOpen}
          rightWidth={detailWidth}
          persistWidthKey={persistDetailWidthKey}
          right={<DetailPane {...props} />}
        >
          <Flex direction="column" h="full" minW={0}>
            {!props.hideChrome && (
              <Toolbar
                start={<ScreenChrome {...props} />}
                end={actions}
                onClose={!isDetailOpen ? onClose : undefined}
              />
            )}
            {props.aboveThread}
            <ConversationPane
              {...props}
              screen={screen}
              renderToolUse={renderToolUse}
              renderMessageFooter={renderMessageFooter}
              composerHidden={isAnswering}
            />
          </Flex>
        </SplitScreen>
      </Flex>
      {canvasModal}
      {screen.conversationId && <LiveConversation conversationId={screen.conversationId} />}
    </ConversationScreenProvider>
  )
}
