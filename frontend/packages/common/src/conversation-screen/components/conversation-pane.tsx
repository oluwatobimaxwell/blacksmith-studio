import { Link } from 'react-router-dom'
import { Conversation, Flex, type MessageFooterRenderer } from '@blacksmith/ui-kit'
import { MESSAGE_EDIT_WINDOW_MS, MESSAGE_SENDER_IDS } from '../../utils'
import type { ConversationScreenProps, ConversationScreenState } from '../types'
import { composerDraftKey, sendWithAttached } from '../utils'
import { COMPOSER_ATTACHMENT_OPTIONS } from './composer-attachments'

type ConversationPaneProps = Pick<
  ConversationScreenProps,
  | 'renderToolUse'
  | 'onMessageRetry'
  | 'allowMessageManagement'
  | 'hideComposerWhenEmpty'
  | 'composerDisabled'
  | 'composerDisabledReason'
  | 'composerPlaceholder'
  | 'composerMaxLength'
  | 'composerMinRows'
  | 'composerMaxRows'
  | 'composerLeftTray'
  | 'composerRightTray'
  | 'composerFloatingPanel'
  | 'composerOnMention'
  | 'composerMentionApiRef'
  | 'composerAttached'
  | 'emptyStateTitle'
  | 'emptyStateDescription'
  | 'emptyState'
> & {
  screen: ConversationScreenState
  renderMessageFooter?: MessageFooterRenderer
  /** A form inside a message is open, so the composer steps aside. */
  composerHidden?: boolean
}

export function ConversationPane({
  screen,
  renderToolUse,
  renderMessageFooter,
  composerHidden,
  onMessageRetry,
  allowMessageManagement = false,
  hideComposerWhenEmpty,
  composerDisabled,
  composerDisabledReason,
  composerPlaceholder,
  composerMaxLength,
  composerMinRows,
  composerMaxRows,
  composerLeftTray,
  composerRightTray,
  composerFloatingPanel,
  composerOnMention,
  composerMentionApiRef,
  composerAttached,
  emptyStateTitle,
  emptyStateDescription,
  emptyState,
}: ConversationPaneProps) {
  const { thread } = screen

  return (
    <Flex flex={1} minH={0} direction="column">
      <Conversation
        linkAs={Link}
        currentUserId={MESSAGE_SENDER_IDS.user}
        participants={screen.participants}
        messages={thread.displayMessages}
        onSend={sendWithAttached(thread.onSend, composerAttached)}
        isLoading={screen.isLoading || thread.isLoadingMessages}
        isSending={thread.isSending}
        errorMessage={screen.errorMessage}
        hasOlder={thread.hasOlder}
        isFetchingOlder={thread.isFetchingOlder}
        onLoadOlder={thread.onLoadOlder}
        renderToolUse={renderToolUse}
        renderMessageFooter={renderMessageFooter}
        onMessageRetry={onMessageRetry ?? thread.retryMessage}
        onRetryTurn={thread.retryTurn}
        onEditRetry={thread.editRetry}
        onMessageEdit={allowMessageManagement ? thread.editMessage : undefined}
        onMessageDelete={allowMessageManagement ? thread.unsendMessage : undefined}
        messageEditWindowMs={allowMessageManagement ? MESSAGE_EDIT_WINDOW_MS : undefined}
        hideComposerWhenEmpty={hideComposerWhenEmpty}
        composerHidden={composerHidden}
        composerDisabled={composerDisabled ?? !screen.conversationId}
        composerDisabledReason={
          composerDisabledReason ?? (screen.isBootstrapping ? 'Getting things ready…' : undefined)
        }
        composerPlaceholder={composerPlaceholder}
        composerMaxLength={composerMaxLength}
        composerMinRows={composerMinRows}
        composerMaxRows={composerMaxRows}
        composerLeftTray={composerLeftTray}
        composerRightTray={composerRightTray}
        composerFloatingPanel={composerFloatingPanel}
        composerOnMention={composerOnMention}
        composerMentionApiRef={composerMentionApiRef}
        composerContext={composerAttached?.chips}
        composerHasContext={composerAttached?.hasAny}
        composerAllowAttachments
        composerAttachmentOptions={COMPOSER_ATTACHMENT_OPTIONS}
        composerPersistDraftKey={composerDraftKey(screen.conversationId)}
        emptyStateTitle={emptyStateTitle}
        emptyStateDescription={emptyStateDescription}
        emptyState={emptyState}
      />
    </Flex>
  )
}
