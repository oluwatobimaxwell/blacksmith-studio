import { AtSign, Square } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { PANEL_DROP_ATTRIBUTE } from '@/features/studio-panel'
import type { ChatTarget } from '@/api/hooks/chat'
import { IconButton } from '@blacksmith/ui-kit'
import type { RunControls } from '../../run/hooks/use-run-controls'
import type { QuickAction } from '../utils/quick-action'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import type { StudioComposer as ComposerState } from '../hooks/use-studio-composer'
import { ComposerBox } from './composer-box'
import { ComposerReferences } from './composer-references'
import { ComposerPlusMenu } from './composer-plus-menu'
import { ComposerRepository } from './composer-repository'
import { SessionTray } from './session-tray'
import { WorkingStyleMenu } from './working-style-menu'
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
  /** Who the box is addressed to, when not the chat's own agent, such as a Flow stage's agent at work. */
  placeholder?: string
}

const ANSWERING_PLACEHOLDER = 'Answer above, or write your answer here'

/** Writing to the teammate in one row: a `+` menu of what can go with the message and how the agent works, the box,
 *  and stopping the reply under way beside send, like Esc in the CLI: the session stays open. Under the card, the
 *  branch the work starts from, and the session's usage and ending it.
 *  A message shows at once and is sent in the background, never holding the box.
 *  `/` at the start opens the `+` menu's quick actions, with their search, and `\` starting a word its codebase files. Files dragged in from the code, design notes dragged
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
  placeholder,
}: Props) {
  return (
    // Where a ticket dragged off a board, which the browser does not carry, is dropped too.
    <Box {...{ [PANEL_DROP_ATTRIBUTE]: '' }}>
      <ComposerBox
        placeholder={isAnswering ? ANSWERING_PLACEHOLDER : (placeholder ?? composer.placeholder)}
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
              appCards={composer.appCards}
              onRemoveAppCard={composer.removeAppCard}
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
        renderAttach={(attach) => (
          <ComposerPlusMenu
            projectId={projectId}
            target={target}
            composer={composer}
            attach={attach}
            source={codebaseSourceOf(work)}
            quickActions={quickActions}
          />
        )}
        layout="inline"
        rightTray={
          controls.isReplying && !composer.isDisabled ? (
            // Apart from ending the session: stopping a reply keeps it open.
            <IconButton
              aria-label="Stop the reply"
              icon={<Square size={12} fill="currentColor" />}
              variant="subtle"
              size="sm"
              borderRadius="lg"
              isLoading={controls.isInterrupting}
              onClick={controls.interrupt}
            />
          ) : undefined
        }
        footer={
          // What is set for the work, under the card: the repository, the branch the work starts from and the working
          // style when it is not the usual one, then the session's usage and ending it.
          <HStack justify="space-between" spacing="sm" minW={0}>
            <HStack spacing="2px" minW={0}>
              <ComposerRepository />
              {composer.canPickTicket && <BaseBranchPicker projectId={projectId} work={work} />}
              <WorkingStyleMenu />
            </HStack>
            <HStack spacing="2px" flexShrink={0}>
              <SessionTray
                projectId={projectId}
                controls={controls}
                teammate={teammate}
                target={target}
                canEnd={!composer.isDisabled}
              />
            </HStack>
          </HStack>
        }
        minRows={1}
        maxRows={8}
      />
    </Box>
  )
}
