import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AgentAvatar } from '../agent-avatar'

describe('AgentAvatar', () => {
  it('should name the agent when it is not working', () => {
    render(<AgentAvatar animated />)
    expect(screen.getByRole('img', { name: 'Agent' })).toBeInTheDocument()
  })

  it('should say the agent is working while it is', () => {
    render(<AgentAvatar isWorking />)
    expect(screen.getByRole('img', { name: 'Agent, working' })).toBeInTheDocument()
  })

  it('should say what it is told to', () => {
    render(<AgentAvatar isWorking label="Agent is on 2 tickets" />)
    expect(screen.getByRole('img', { name: 'Agent is on 2 tickets' })).toBeInTheDocument()
  })
})
