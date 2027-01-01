import { Box } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { ArrowRight, Bot } from 'lucide-react'
import { TicketCodeLink } from '@/shared/ticket-link'
import { nextFlowStage } from '@/shared/utils'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { TodoTaskList } from '../../conversation/components/todo-list/todo-task-list'
import { flowStageName } from '../../conversation/utils/flow-stage-label'
import type { StageAtWork } from '../../conversation/utils/stage-at-work'
import { subAgentTitle } from '../../conversation/utils/sub-agent-state'
import { STAGE_CONTROL, STAGE_MESSAGES } from '../utils/stage-messages'
import { ComposerNotice } from './composer-notice'

interface Props {
  stage: StageAtWork | null
  /** Sends the stage's agent a message; null while the chat cannot take one. */
  send: ((text: string) => void) | null
  /** Picks a stopped part up again where it stopped. */
  onContinue: () => void
  isContinuing?: boolean
  onSelect: (selection: PanelSelection) => void
}

/** A Flow stage's agent over the composer while it works the ticket: who is on which stage, what it has done and is on
 *  now, and its task list. Its controls are messages to it, which it answers like any other: pause, carry on, or wrap
 *  up and move the ticket on. Nothing when no stage's agent is at work in the chat. */
export function StageWorkNotice({ stage, send, onContinue, isContinuing = false, onSelect }: Props) {
  if (!stage) return null
  const { item } = stage
  const next = nextFlowStage(item.flow.stage)
  const control = STAGE_CONTROL[stage.state]
  return (
    <ComposerNotice
      icon={Bot}
      isLive={stage.state === 'working'}
      title={`${subAgentTitle(item)}${STAGE_CONTROL[stage.state].standing}`}
      detail={stage.taskCode && <TicketCodeLink taskId={stage.taskId} code={stage.taskCode} />}
      footer={
        <>
          {send && (
            <>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<control.icon size={13} aria-hidden />}
                isLoading={isContinuing}
                onClick={() => (control.message ? send(control.message) : onContinue())}
              >
                {control.label}
              </Button>
              {next && stage.state !== 'stopped' && (
                <Button
                  size="sm"
                  variant="subtle"
                  rightIcon={<ArrowRight size={13} aria-hidden />}
                  onClick={() => send(STAGE_MESSAGES.next(next))}
                >
                  Move to {flowStageName(next)}
                </Button>
              )}
            </>
          )}
          <Button
            size="sm"
            variant="subtle"
            ml="auto"
            onClick={() => onSelect({ type: 'sub-agent', id: item.id, item })}
          >
            Transcript
          </Button>
        </>
      }
    >
      {stage.summary && (
        <Text fontSize="13px" color="ink.faint" lineHeight="1.45">
          {stage.summary}
        </Text>
      )}
      {stage.now && (
        <Text fontSize="13px" color="ink.muted" lineHeight="1.45" noOfLines={2} mt={stage.summary ? '2px' : 0}>
          {stage.now}
        </Text>
      )}
      {stage.todo && (
        <Box mt="sm">
          <TodoTaskList tasks={stage.todo} />
        </Box>
      )}
    </ComposerNotice>
  )
}
