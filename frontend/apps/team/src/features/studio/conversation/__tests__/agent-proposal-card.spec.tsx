import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { AgentProposal } from '@blacksmith/api'
import { AgentProposalCard } from '../components/agent-proposal/agent-proposal-card'
import { AgentProposalsContext } from '../components/agent-proposal/agent-proposals-context'
import type { StudioAgentProposals } from '../hooks/use-studio-agent-proposals'

function proposal(over: Partial<AgentProposal> = {}): AgentProposal {
  return {
    id: 'p1',
    run_id: 'r1',
    title: 'Use staging server',
    why: 'Feature environments have no server.',
    changes: [{ kind: 'use_server', summary: "Deploy feature environments to Staging's servers" }],
    state: 'waiting',
    result: '',
    deployment_id: null,
    created_at: '',
    decided_at: null,
    ...over,
  } as AgentProposal
}

function show(value: AgentProposal, over: Partial<StudioAgentProposals> = {}) {
  const proposals: StudioAgentProposals = {
    byId: new Map(),
    canAnswer: true,
    answer: vi.fn(),
    answeringId: null,
    errorMessage: null,
    ...over,
  }
  render(
    <AgentProposalsContext.Provider value={proposals}>
      <AgentProposalCard proposal={value} />
    </AgentProposalsContext.Provider>,
  )
  return proposals
}

describe('AgentProposalCard', () => {
  it('should show what changes and why, and confirm it', async () => {
    const proposals = show(proposal())

    expect(screen.getByText("Deploy feature environments to Staging's servers")).toBeInTheDocument()
    expect(screen.getByText('Feature environments have no server.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(proposals.answer).toHaveBeenCalledWith('p1', true)
  })

  it('should decline it', async () => {
    const proposals = show(proposal())

    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))

    expect(proposals.answer).toHaveBeenCalledWith('p1', false)
  })

  it('should show how it went once answered, with nothing left to press', () => {
    show(proposal({ state: 'failed', result: "Those are production's servers." } as Partial<AgentProposal>))

    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(screen.getByText("Those are production's servers.")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
  })

  it('should leave answering out when the chat cannot be answered', () => {
    show(proposal(), { canAnswer: false })

    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
  })
})
