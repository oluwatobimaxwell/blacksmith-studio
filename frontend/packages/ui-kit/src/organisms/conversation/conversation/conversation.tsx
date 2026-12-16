import { Box, VStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import { Composer } from '../composer'
import { EmptyConversationView } from './empty-conversation-view'
import { ErrorBanner } from './error-banner'
import { LoadingSkeleton } from './loading-skeleton'
import { MessageList } from './message-list'
import { useThreadScroll } from './hooks/use-thread-scroll'
import type { ConversationProps, RailProps } from './types'

/**
 * Reusable threaded chat surface.
 *
 * Pure presentation + composer. State management (fetching, sending,
 * retrying) lives at the page level. Pass messages in, get an
 * `onSend(text)` callback out.
 *
 * Designed for: 1:1 AI conversations, multi-agent group chats, human
 * channels. Anywhere a message stream needs to be rendered.
 */
export function Conversation({
  linkAs,
  messages,
  currentUserId,
  participants,
  onSend,
  onStop,
  isLoading = false,
  isSending = false,
  errorMessage = null,
  onErrorRetry,
  header,
  emptyState,
  emptyStateTitle = 'Start the conversation',
  emptyStateDescription = 'Send your first message — the thread will pick up from there.',
  composerPlaceholder,
  composerDisabled,
  hideComposerWhenEmpty = false,
  composerHidden = false,
  composerDisabledReason,
  composerAllowAttachments,
  composerAttachmentOptions,
  composerMaxAttachments,
  composerMaxFileSize,
  composerMaxLength,
  onSlashCommand,
  composerMinRows,
  composerMaxRows,
  composerLeftTray,
  composerRightTray,
  onVoiceInput,
  isRecording,
  contentMaxW = '860px',
  contentPx = 'lg',
  hasOlder = false,
  isFetchingOlder = false,
  onLoadOlder,
  renderToolUse,
  renderMessageFooter,
  onMessageRetry,
  onRetryTurn,
  onEditRetry,
  onMessageEdit,
  onMessageDelete,
  messageEditWindowMs,
  composerOnMention,
  composerMentionApiRef,
  composerFloatingPanel,
  composerPersistDraftKey,
  composerContext,
  composerHasContext,
}: ConversationProps) {
  const { scrollRef, bottomRef } = useThreadScroll(messages)

  const isEmpty = !isLoading && messages.length === 0
  const isHiddenWhileEmpty = hideComposerWhenEmpty && isEmpty
  // A composer nobody can type into is not an invitation — it is a
  // greyed box in the place an invitation goes, and the reader is
  // left to work out from a dimmed border that the thread is closed.
  // The reason takes its place instead, which is the part that was
  // worth showing.
  const showComposer = !composerDisabled && !isHiddenWhileEmpty
  const disabledNote = composerDisabled && !isHiddenWhileEmpty ? composerDisabledReason : null

  const railProps: RailProps = {
    w: 'full',
    maxW: contentMaxW,
    mx: 'auto',
    px: contentPx,
  }

  return (
    <VStack align="stretch" gap="md" w="full" h="100%" minH={0}>
      {header && (
        <Box flexShrink={0} {...railProps}>
          {header}
        </Box>
      )}

      {errorMessage && (
        <Box flexShrink={0} {...railProps}>
          <ErrorBanner message={errorMessage} onRetry={onErrorRetry} />
        </Box>
      )}

      <Box ref={scrollRef} flex={1} minH={0} w="full" overflowY="auto">
        {isLoading ? (
          <Box {...railProps} py="md">
            <LoadingSkeleton />
          </Box>
        ) : isEmpty ? (
          <Box {...railProps} minH="full" display="flex" alignItems="center" justifyContent="center">
            <EmptyConversationView custom={emptyState} title={emptyStateTitle} description={emptyStateDescription} />
          </Box>
        ) : (
          <MessageList
            linkAs={linkAs}
            messages={messages}
            participants={participants}
            currentUserId={currentUserId}
            renderToolUse={renderToolUse}
            renderMessageFooter={renderMessageFooter}
            onMessageRetry={onMessageRetry}
            onMessageEdit={onMessageEdit}
            onMessageDelete={onMessageDelete}
            messageEditWindowMs={messageEditWindowMs}
            onRetryTurn={onRetryTurn}
            onEditRetry={onEditRetry}
            isSending={isSending}
            hasOlder={hasOlder}
            isFetchingOlder={isFetchingOlder}
            onLoadOlder={onLoadOlder}
            onLoadOlderClick={() => onLoadOlder?.()}
            bottomRef={bottomRef}
            railProps={railProps}
          />
        )}
      </Box>

      {disabledNote && (
        <Box flexShrink={0} pb="md" {...railProps}>
          <Text fontSize="12px" color="ink.faint" textAlign="center" lineHeight="1.5">
            {disabledNote}
          </Text>
        </Box>
      )}

      {showComposer && (
        <Box flexShrink={0} bg="transparent" pb="md" {...railProps} display={composerHidden ? 'none' : undefined}>
          <Composer
            onSend={onSend}
            onStop={onStop}
            isSending={isSending}
            disabled={composerDisabled}
            disabledReason={composerDisabledReason}
            placeholder={composerPlaceholder ?? 'Reply…'}
            allowAttachments={composerAllowAttachments}
            attachmentOptions={composerAttachmentOptions}
            maxAttachments={composerMaxAttachments}
            maxFileSize={composerMaxFileSize}
            maxLength={composerMaxLength}
            onSlashCommand={onSlashCommand}
            minRows={composerMinRows}
            maxRows={composerMaxRows}
            leftTray={composerLeftTray}
            rightTray={composerRightTray}
            onVoiceInput={onVoiceInput}
            isRecording={isRecording}
            onMention={composerOnMention}
            mentionApiRef={composerMentionApiRef}
            floatingPanel={composerFloatingPanel}
            persistDraftKey={composerPersistDraftKey}
            context={composerContext}
            hasContext={composerHasContext}
          />
        </Box>
      )}
    </VStack>
  )
}

export type { ConversationProps } from './types'
export type { ComposerMentionApi } from '../composer'
