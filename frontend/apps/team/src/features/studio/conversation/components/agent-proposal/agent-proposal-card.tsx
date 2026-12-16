import { memo } from 'react'
import { Check, Settings2 } from 'lucide-react'
import type { AgentProposal } from '@blacksmith/api'
import { ChatCard, ChatCardNotice, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import { agentProposalBadge } from '../../utils/agent-proposal-badge'
import { proposalChangeLines } from '../../utils/proposal-change-lines'
import { ConfirmActions } from '../chat-card/confirm-actions'
import { AgentProposalChanges } from './agent-proposal-changes'
import { useAgentProposals } from './agent-proposals-context'

interface Props {
  proposal: AgentProposal
}

/** Changes the teammate proposed to the project's environments: what changes and why, confirmed or declined right
 *  here, then how it went. Nothing is changed before it is confirmed. */
export const AgentProposalCard = memo(function AgentProposalCard({ proposal }: Props) {
  const proposals = useAgentProposals()
  const badge = agentProposalBadge(proposal)
  const isWaiting = proposal.state === 'waiting'

  return (
    <ChatCard
      icon={Settings2}
      title={proposal.title || 'Change the environment'}
      status={!isWaiting && <ChatCardStatus label={badge.label} intent={badge.intent} />}
      description={proposal.why}
      notice={isWaiting && <ChatCardNotice label="Needs your input" />}
      footer={
        isWaiting &&
        proposals.canAnswer && (
          <ConfirmActions
            confirmLabel="Confirm"
            confirmIcon={<Check size={12} />}
            isAnswering={proposals.answeringId === proposal.id}
            errorMessage={proposals.errorMessage}
            onAnswer={(isConfirmed) => proposals.answer(proposal.id, isConfirmed)}
          />
        )
      }
    >
      <AgentProposalChanges lines={proposalChangeLines(proposal)} isMade={proposal.state === 'applied'} />
      {proposal.result && !isWaiting && (
        <ChatCardRow>
          <Text fontSize="12.5px" color={proposal.state === 'failed' ? 'danger' : 'ink.muted'} lineHeight="1.55">
            {proposal.result}
          </Text>
        </ChatCardRow>
      )}
    </ChatCard>
  )
})
