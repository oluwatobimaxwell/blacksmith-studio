import { AgentProposalStateEnum, type AgentProposal } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { AgentProposalEvent } from '../types'
import { liveByStage } from './live-by-stage'

/** How far along a proposal is. */
const STAGE: Record<AgentProposal['state'], number> = {
  [AgentProposalStateEnum.WAITING]: 0,
  [AgentProposalStateEnum.APPLIED]: 1,
  [AgentProposalStateEnum.FAILED]: 1,
  [AgentProposalStateEnum.DECLINED]: 1,
  [AgentProposalStateEnum.EXPIRED]: 1,
}

/** The chat's proposals, newest first, with each change the socket sent. */
export function liveAgentProposals(
  fetched: readonly AgentProposal[],
  messages: readonly ChannelMessage<AgentProposalEvent>[],
): readonly AgentProposal[] {
  return liveByStage(
    fetched,
    messages.map(({ data }) => data.proposal),
    (each) => STAGE[each.state],
  )
}
