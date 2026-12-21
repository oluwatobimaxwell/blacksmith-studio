import type { ReactNode } from 'react'
import { Flex, Wrap, WrapItem } from '@chakra-ui/react'
import { AttachmentTile, Text, type ConversationAttachment } from '@blacksmith/ui-kit'
import { ownerMessage } from '../utils/owner-message'
import { SentChangeRequest } from './sent-change-request'
import { MessageReferences } from './message-references'
import { SentDesignNotes } from './sent-design-notes'
import { SentArtifacts } from './sent-artifacts'
import { SentThreats } from './sent-threats'
import { SentLogs } from './sent-logs'
import { SentComment } from './sent-comment'
import { TaskBriefCard } from './task-brief-card'
import { SkillCommandChip } from './skill-command-chip'
import { ChosenAnswer } from './chosen-answer'
import { OwnerBubbleActions } from './owner-bubble-actions'
import { LinkedText } from './linked-text'
import { LinkPreviewCard } from './link-preview-card'

interface Props {
  /** Who said it and when: "You · 10:08 AM". */
  label: string
  body: string
  /** The files sent with it, above the words, each opening in the viewer. */
  attachments?: ConversationAttachment[]
  /** Fainter while it is on its way. */
  isSending?: boolean
  /** Under the bubble: that it is on its way, or what went wrong and what to do. */
  footnote?: ReactNode
  /** Sends it again; none for a message on its way, or where the reader cannot write. */
  onResend?: () => void
}

/** Something the developer said, on their side of the chat; a skill they ran shows as its command, and the code, the
 *  review comments and design notes, the threats, artifacts, log lines, comment or ticket it hands on, and the app or picked element it asks a change of, show above its words, whose addresses are links, the first previewed under them; an option picked on a question shows as that option, ticked. Who said it and when shows on hover, beside copying it and sending
 *  it again, so a run of messages reads as words rather than labels. */
export function OwnerBubble({ label, body, attachments = [], isSending = false, footnote, onResend }: Props) {
  const { message, designNotes, threats, docs, logs, comment, brief, app, element, text, ran, chose } =
    ownerMessage(body)
  return (
    <Flex as="article" role="group" direction="column" align="flex-end" gap="xs" pl={{ base: 'lg', md: 'xxl' }}>
      {attachments.length > 0 && (
        <Wrap spacing="sm" justify="flex-end" opacity={isSending ? 0.7 : 1} transition="opacity 0.2s ease">
          {attachments.map((attachment) => (
            <WrapItem key={attachment.id}>
              <AttachmentTile attachment={attachment} isOwn />
            </WrapItem>
          ))}
        </Wrap>
      )}
      <MessageReferences message={message} isSending={isSending} />
      {designNotes.length > 0 && <SentDesignNotes notes={designNotes} isSending={isSending} />}
      {threats.length > 0 && <SentThreats threats={threats} isSending={isSending} />}
      {docs.length > 0 && <SentArtifacts docs={docs} isSending={isSending} />}
      {logs.length > 0 && <SentLogs logs={logs} isSending={isSending} />}
      {comment && <SentComment comment={comment} isSending={isSending} />}
      {brief && <TaskBriefCard brief={brief} isSending={isSending} />}
      {(app || element) && <SentChangeRequest app={app} element={element} isSending={isSending} />}
      {text && (
        <Text
          bg="surface.raised"
          color="ink"
          borderRadius="18px 18px 6px 18px"
          px="14px"
          py="9px"
          fontSize="14px"
          lineHeight="1.55"
          whiteSpace="pre-wrap"
          wordBreak="break-word"
          maxW="full"
          opacity={isSending ? 0.7 : 1}
          transition="opacity 0.2s ease"
          title={label}
        >
          {ran ? (
            <>
              <SkillCommandChip skill={ran.skill} />
              {ran.rest && ` ${ran.rest}`}
            </>
          ) : chose ? (
            <ChosenAnswer label={chose} />
          ) : (
            <LinkedText>{text}</LinkedText>
          )}
        </Text>
      )}
      {text && !ran && !chose && <LinkPreviewCard text={text} />}
      {footnote ?? (
        <Flex align="center" gap="xs">
          <Text
            fontSize="11px"
            color="ink.faint"
            opacity={0}
            transition="opacity 0.15s ease"
            _groupHover={{ opacity: 1 }}
            _groupFocusWithin={{ opacity: 1 }}
          >
            {label}
          </Text>
          {text && <OwnerBubbleActions text={text} onResend={onResend} />}
        </Flex>
      )}
    </Flex>
  )
}
