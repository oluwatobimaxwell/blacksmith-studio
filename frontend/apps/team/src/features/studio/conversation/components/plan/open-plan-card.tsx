import { ListChecks } from 'lucide-react'
import type { PresentedPlan } from '@blacksmith/common'
import { ChatCard, ChatCardAction, ChatCardNotice, ChatCardRow, Flex, Text, Textarea } from '@blacksmith/ui-kit'
import { usePlanDecision } from '../../hooks/use-plan-decision'
import { isSendKeys } from '../../utils/is-send-keys'
import { SendPill } from '../question/send-pill'
import { PlanText } from './plan-text'

interface Props {
  planRef: string
  plan: PresentedPlan
}

/** A plan the teammate's reply waits on: approving it builds it in the same reply; keeping planning sends it back with
 *  what to change. ⌘/Ctrl+Enter approves, or sends it back while a note is being written. */
export function OpenPlanCard({ planRef, plan }: Props) {
  const decision = usePlanDecision(planRef)

  return (
    <ChatCard
      icon={ListChecks}
      notice={<ChatCardNotice label="Needs your input" />}
      title="Plan to approve"
      isWide
      onKeyDown={(event) => {
        if (!isSendKeys(event) || decision.isSending) return
        if (decision.isSendingBack) decision.sendBack()
        else decision.approve()
      }}
      footer={
        decision.isSendingBack ? (
          <Flex gap="xs">
            <ChatCardAction variant="subtle" onClick={decision.cancelSendingBack}>
              Cancel
            </ChatCardAction>
            <SendPill
              label="Send back"
              isDisabled={!decision.canSendBack}
              isSending={decision.isSending}
              onSend={decision.sendBack}
            />
          </Flex>
        ) : (
          <Flex gap="xs">
            <ChatCardAction variant="subtle" isDisabled={decision.isSending} onClick={decision.skip}>
              Skip
            </ChatCardAction>
            <ChatCardAction isDisabled={decision.isSending} onClick={decision.startSendingBack}>
              Keep planning
            </ChatCardAction>
            <SendPill label="Approve and build" isSending={decision.isSending} onSend={decision.approve} />
          </Flex>
        )
      }
    >
      <ChatCardRow>
        <PlanText plan={plan.plan} />
      </ChatCardRow>
      {decision.isSendingBack && (
        <ChatCardRow>
          <Textarea
            autoFocus
            rows={3}
            fontSize="13.5px"
            value={decision.note}
            placeholder="What should change in the plan?"
            aria-label="What should change in the plan"
            onChange={(event) => decision.setNote(event.target.value)}
          />
        </ChatCardRow>
      )}
      {decision.errorMessage && !decision.isSending && (
        <ChatCardRow>
          <Text fontSize="12.5px" color="danger">
            {decision.errorMessage}
          </Text>
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
