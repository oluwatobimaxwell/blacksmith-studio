/**
 * The layout both start screens now share.
 *
 * It carries almost nothing of its own: what it owns is the order —
 * what this is at the top, how it will go above the button, and one
 * button at the foot — and the promise that a flow with nothing to
 * decide still gets that button.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { Entrance } from '../entrance'
import { EntranceSetting } from '../entrance-setting'

describe('Entrance', () => {
  it('should take the action when the one button is pressed', async () => {
    const onAction = vi.fn()
    const user = userEvent.setup()
    render(
      <Entrance
        headline={<h1>Authentication is not authorisation</h1>}
        actionLabel="Start the lesson"
        onAction={onAction}
      />,
    )

    await user.click(await screen.findByRole('button', { name: /start the lesson/i }))

    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('should keep the button for a flow with nothing to decide', async () => {
    render(<Entrance headline={<h1>Go</h1>} actionLabel="Join" onAction={vi.fn()} />)

    expect(await screen.findByRole('button', { name: 'Join' })).toBeInTheDocument()
  })

  it('should show the settings it is given', async () => {
    render(
      <Entrance
        headline={<h1>Go</h1>}
        settings={
          <EntranceSetting label="How you'll join">
            <span>Chat</span>
          </EntranceSetting>
        }
        actionLabel="Join"
        onAction={vi.fn()}
      />,
    )

    expect(await screen.findByText("How you'll join")).toBeInTheDocument()
  })

  it('should refuse the action while a note explains why', async () => {
    const onAction = vi.fn()
    const user = userEvent.setup()
    render(
      <Entrance
        headline={<h1>Go</h1>}
        note="Complete the onboarding first."
        actionLabel="Join"
        onAction={onAction}
        isActionDisabled
      />,
    )

    expect(await screen.findByText(/complete the onboarding first/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Join' }))
    expect(onAction).not.toHaveBeenCalled()
  })
})
