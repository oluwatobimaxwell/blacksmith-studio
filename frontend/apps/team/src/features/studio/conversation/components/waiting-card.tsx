import { Clock, RotateCw, Server } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardStatus, useDisclosure } from '@blacksmith/ui-kit'
import { SandboxesDrawer } from '../../sandboxes'
import { timeOfDay } from '../../utils/time-of-day'
import type { RunWaiting } from '../utils/run-waiting'

interface Props {
  waiting: RunWaiting
}

/** A turn asked for that has not started: why, since when, the project's sandboxes to free one, and asking again.
 *  The sandboxes are only read while their drawer is open. */
export function WaitingCard({ waiting }: Props) {
  const sandboxes = useDisclosure()
  return (
    <>
      <ChatCard
        role="status"
        icon={Clock}
        title="Waiting for an agent computer"
        status={<ChatCardStatus label={`Since ${timeOfDay(waiting.since)}`} intent="warning" />}
        description={waiting.reason}
        footer={
          <>
            <ChatCardAction leftIcon={<Server size={12} aria-hidden />} onClick={sandboxes.onOpen}>
              See sandboxes
            </ChatCardAction>
            {waiting.onTryAgain && (
              <ChatCardAction
                variant="primary"
                leftIcon={<RotateCw size={12} aria-hidden />}
                isLoading={waiting.isTryingAgain}
                onClick={waiting.onTryAgain}
              >
                Try again
              </ChatCardAction>
            )}
          </>
        }
      />
      {sandboxes.isOpen && <SandboxesDrawer projectId={waiting.projectId} isOpen onClose={sandboxes.onClose} isForWaitingTurn />}
    </>
  )
}
