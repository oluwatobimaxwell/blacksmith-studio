import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { EmptyConversation } from '../components/empty/empty-conversation'
import { ticketIntro } from '../utils/chat-intro'
import { STUDIO_SKILLS } from '../../composer/utils/skill-commands'

const TEAMMATE = { name: 'Maya', avatarUrl: null }
const INTRO = ticketIntro({ code: 'TXN-004', title: 'Paginate the reviews list' }, 'Maya')

function show(onStart?: (message: string) => void) {
  render(
    <EmptyConversation
      intro={INTRO}
      starters={STUDIO_SKILLS.starters}
      teammate={TEAMMATE}
      composer={<textarea aria-label="Message Maya" />}
      onStart={onStart}
    />,
  )
}

describe('EmptyConversation', () => {
  it('should name the ticket and ask what the teammate should work on, above the composer', () => {
    show()

    expect(screen.getByText('TXN-004')).toBeInTheDocument()
    expect(screen.getByText(/Paginate the reviews list/)).toBeInTheDocument()
    expect(screen.getByText('What should Maya work on?')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message Maya' })).toBeInTheDocument()
    expect(screen.getByText(/Every change goes to this ticket's branch/)).toBeInTheDocument()
  })

  it('should send a starter skill as the first message, by its command', async () => {
    const onStart = vi.fn()
    show(onStart)

    await userEvent.click(screen.getByRole('button', { name: /Plan the work/ }))

    expect(onStart).toHaveBeenCalledWith('/plan')
  })

  it('should leave the starter prompts disabled for a reader who cannot chat', () => {
    show()

    expect(screen.getByRole('button', { name: /Plan the work/ })).toBeDisabled()
  })
})
