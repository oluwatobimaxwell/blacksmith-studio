import { AtSign, Square } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { PANEL_DROP_ATTRIBUTE } from '@/features/studio-panel'
import type { ChatTarget } from '@/api/hooks/chat'
import { Divider, IconButton, OverflowItem, OverflowRow } from '@blacksmith/ui-kit'
import type { RunControls } from '../../run/hooks/use-run-controls'
import type { QuickAction } from '../utils/quick-action'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import type { StudioComposer as ComposerState } from '../hooks/use-studio-composer'
import { ComposerBox } from './composer-box'
import { ComposerReferences } from './composer-references'
import { QuickActionsMenu } from './quick-actions-menu'
import { FileMentionMenu } from './file-mention-menu'
import { SessionTray } from './session-tray'
import { WorkingStyleMenu } from './working-style-menu'
import { ReviewIssuesMenu } from './review-issues-menu'
import { TicketPicker } from './ticket-picker'
import { BaseBranchPicker } from './base-branch-picker'
import { codebaseSourceOf, type StudioBranch } from '../../utils/studio-branch'

/** What the server takes with one message: ten files of up to 20 MB. */
import { MAX_FILE_BYTES, MAX_FILES, MAX_PICTURE_BYTES } from '../utils/attachment-limits'

interface Props {
  projectId: string
  composer: ComposerState
  controls: RunControls
  /** The teammate, for ending the session. */
  teammate: StudioPerson
  /** The ticket or project session, for its session's usage. */
  target: ChatTarget
  /** Its branch, for choosing the one a chat's work starts from before its first push. */
  work: StudioBranch
  /** The skills and the pull request's actions, offered from the composer. */
  quickActions: readonly QuickAction[]
  /** The reply waits on a question or a plan: a message sent now is its answer, or what to change in the plan. */
  isAnswering?: boolean
  /** What the developer might send next, predicted after the teammate's latest reply: Tab writes it in. */
  suggestion?: string
}

const ANSWERING_PLACEHOLDER = 'Answer above, or write your answer here'

/** Writing to the teammate, with files, quick actions and the working style on the left, and the session's usage and
 *  ending it on the right, and stopping the reply under way, like Esc in the CLI: the session stays open.
 *  A message shows at once and is sent in the background, never holding the box.
 *  `/` at the start opens the quick actions, with their search, and `\` starting a word the codebase's files. Files dragged in from the code, design notes dragged
 *  from the Notes tab, threats dragged from the Security center, and lines kept from a comment on them wait above the
 *  box as chips and go with the message. */
export function StudioComposer({
  projectId,
  composer,
  controls,
  teammate,
  target,
  work,
  quickActions,
  isAnswering = false,
  suggestion = '',
}: Props) {
  return (
    // Where a ticket dragged off a board, which the browser does not carry, is dropped too.
    <Box {...{ [PANEL_DROP_ATTRIBUTE]: '' }}>
      <ComposerBox
        placeholder={isAnswering ? ANSWERING_PLACEHOLDER : composer.placeholder}
        suggestion={isAnswering ? '' : suggestion}
        draftId={composer.draftId}
        onChange={composer.setDraft}
        focusSignal={composer.focusSignal}
        onSlashCommand={composer.isDisabled ? undefined : composer.onSlashCommand}
        onSend={({ text, attachments }) => composer.sendDraft(text, attachments)}
        context={
          composer.hasContext ? (
            <ComposerReferences
              references={composer.references}
              onRemove={composer.removeReference}
              designNotes={composer.designNotes}
              onRemoveDesignNote={composer.removeDesignNote}
              codeNotes={composer.codeNotes}
              onRemoveCodeNote={composer.removeCodeNote}
              threats={composer.threats}
              onRemoveThreat={composer.removeThreat}
              docs={composer.docs}
              onRemoveDoc={composer.removeDoc}
              logs={composer.logs}
              onRemoveLog={composer.removeLog}
              ticket={composer.ticket}
              onRemoveTicket={composer.removeTicket}
            />
          ) : undefined
        }
        hasContext={composer.hasContext}
        dropTarget={{
          accepts: composer.acceptsDrop,
          onDrop: composer.drop,
          label: 'Drop to add to your message',
          isHeld: composer.isTicketHeld,
          icon: <AtSign size={20} aria-hidden />,
        }}
        allowAttachments={!composer.isDisabled}
        maxAttachments={MAX_FILES}
        maxFileSize={MAX_FILE_BYTES}
        maxImageSize={MAX_PICTURE_BYTES}
        disabled={composer.isDisabled}
        disabledReason={composer.disabledReason}
        leftTray={
          // What goes with the message, beside the kit's attach button: files from the codebase, a ticket to work, review
          // notes to act on. Then how the agent works: a quick action, its working style, the branch the work starts from.
          <OverflowRow moreLabel="More tools">
            <FileMentionMenu
              source={codebaseSourceOf(work)}
              mention={composer.fileMention}
              isDisabled={composer.isDisabled}
            />
            {composer.canPickTicket && (
              <TicketPicker projectId={projectId} onPick={composer.pickTicket} onOpenAll={composer.openTickets} />
            )}
            <ReviewIssuesMenu issues={composer.reviewIssues} isDisabled={composer.isDisabled} />
            <Divider orientation="vertical" h="16px" mx="xs" borderColor="border.subtle" />
            {/* The most reached for: the others go behind More first. */}
            <OverflowItem isPinned>
              <QuickActionsMenu actions={quickActions} isDisabled={composer.isDisabled} slash={composer.slashActions} />
            </OverflowItem>
            <WorkingStyleMenu />
            {composer.canPickTicket && <BaseBranchPicker projectId={projectId} work={work} />}
          </OverflowRow>
        }
        rightTray={
          <HStack spacing="2px">
            <SessionTray
              projectId={projectId}
              controls={controls}
              teammate={teammate}
              target={target}
              canEnd={!composer.isDisabled}
            />
            {controls.isReplying && !composer.isDisabled && (
              <>
                {/* Apart from ending the session: stopping a reply keeps it open. */}
                <Divider orientation="vertical" h="16px" borderColor="border.subtle" />
                <IconButton
                  aria-label="Stop the reply"
                  icon={<Square size={12} fill="currentColor" />}
                  variant="subtle"
                  size="sm"
                  borderRadius="lg"
                  isLoading={controls.isInterrupting}
                  onClick={controls.interrupt}
                />
              </>
            )}
          </HStack>
        }
        minRows={1}
        maxRows={8}
      />
    </Box>
  )
}
