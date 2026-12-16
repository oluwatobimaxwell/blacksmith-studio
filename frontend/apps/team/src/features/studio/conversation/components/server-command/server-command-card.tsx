import { memo } from 'react'
import { Play, Terminal } from 'lucide-react'
import type { ServerCommandAsk } from '@blacksmith/common'
import { CopyableCode } from '@blacksmith/common/copyable-code'
import { ChatCard, ChatCardNotice, ChatCardRow, ChatCardStatus } from '@blacksmith/ui-kit'
import { serverCommandBadge } from '../../utils/server-command-badge'
import { ConfirmActions } from '../chat-card/confirm-actions'
import { ServerCommandOutput } from './server-command-output'
import { useServerCommands } from './server-commands-context'

interface Props {
  id: string
  ask: ServerCommandAsk
}

/** A command the teammate asked to run on the project's server: what it is and why, allowed or declined right here,
 *  then what it printed. */
export const ServerCommandCard = memo(function ServerCommandCard({ id, ask }: Props) {
  const commands = useServerCommands()
  const command = commands.matches[id]
  const badge = command ? serverCommandBadge(command) : null
  const isWaiting = command?.state === 'waiting'
  const isFinished = command?.state === 'succeeded' || command?.state === 'failed'

  return (
    <ChatCard
      icon={Terminal}
      title="Run on the server"
      status={!isWaiting && badge && <ChatCardStatus label={badge.label} intent={badge.intent} />}
      description={ask.why}
      notice={isWaiting && <ChatCardNotice label="Needs your input" />}
      isWide={isFinished}
      footer={
        isWaiting &&
        commands.canAnswer && (
          <ConfirmActions
            confirmLabel="Allow and run"
            confirmIcon={<Play size={12} />}
            isAnswering={commands.answeringId === command.id}
            errorMessage={commands.errorMessage}
            onAnswer={(isAllowed) => commands.answer(command.id, isAllowed)}
          />
        )
      }
    >
      <ChatCardRow>
        <CopyableCode code={ask.command} label="Copy the command" />
      </ChatCardRow>
      {isFinished && (
        <ChatCardRow>
          <ServerCommandOutput output={command.output} error={command.error} />
        </ChatCardRow>
      )}
    </ChatCard>
  )
})
