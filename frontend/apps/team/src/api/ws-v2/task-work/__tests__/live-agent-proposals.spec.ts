import { describe, expect, it } from 'vitest'
import type { AgentProposal } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { AgentProposalEvent } from '../types'
import { liveAgentProposals } from '../utils/live-agent-proposals'

const proposal = (id: string, state: string): AgentProposal => ({ id, state, changes: [] }) as unknown as AgentProposal

const sent = (each: AgentProposal): ChannelMessage<AgentProposalEvent> => ({
  channel: 'project:p1',
  event: 'agent_proposal',
  sender: null,
  data: { action: 'changed', session_id: 's1', proposal: each },
})

const states = (listed: readonly AgentProposal[]) => listed.map((each) => [each.id, each.state])

describe('liveAgentProposals', () => {
  it('should put a proposal the agent just made first', () => {
    expect(states(liveAgentProposals([proposal('a', 'applied')], [sent(proposal('b', 'waiting'))]))).toEqual([
      ['b', 'waiting'],
      ['a', 'applied'],
    ])
  })

  it('should keep a confirmed proposal confirmed when an older waiting message arrives', () => {
    expect(states(liveAgentProposals([proposal('b', 'applied')], [sent(proposal('b', 'waiting'))]))).toEqual([
      ['b', 'applied'],
    ])
  })
})
