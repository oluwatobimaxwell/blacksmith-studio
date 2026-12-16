import { describe, expect, it } from 'vitest'
import { Rocket } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { ChatCard } from './chat-card'
import { ChatCardStatus } from './chat-card-status'

describe('ChatCard', () => {
  it('should show its title, its status and its content', () => {
    render(
      <ChatCard icon={Rocket} title="Deploy" status={<ChatCardStatus label="Live" intent="success" />}>
        <span>feat/client-portal</span>
      </ChatCard>,
    )

    expect(screen.getByText('Deploy')).toBeInTheDocument()
    expect(screen.getByText('Live')).toBeInTheDocument()
    expect(screen.getByText('feat/client-portal')).toBeInTheDocument()
  })

  it('should leave the header out when it has no title, icon or status', () => {
    const { container } = render(
      <ChatCard>
        <span>Only content</span>
      </ChatCard>,
    )

    expect(container.querySelector('svg')).toBeNull()
    expect(screen.getByText('Only content').parentElement?.childElementCount).toBe(1)
  })
})
