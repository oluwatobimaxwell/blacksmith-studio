import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { LatestView } from '../latest-view'

describe('LatestView', () => {
  it('should run the newest view on the page', async () => {
    // A mockup only helps if you know it exists, and what the reader
    // wants from one is to look at it — a title plus a click is the
    // tab again with fewer steps.
    render(<LatestView taskId="task-1" />)

    expect(await screen.findByTitle('Service topology')).toBeInTheDocument()
  })

  it('should name the view and say it is sandboxed', async () => {
    render(<LatestView taskId="task-1" />)

    expect(await screen.findByText(/Service topology · generated, runs sandboxed/)).toBeInTheDocument()
  })

  it('should open the full view from the frame', async () => {
    const { user } = render(<LatestView taskId="task-1" />)

    // The whole canvas expands now, so the exact name picks the one
    // control rather than matching both it and the chrome button.
    await user.click(await screen.findByRole('button', { name: 'Expand Service topology' }))

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('should leave a ticket with no views exactly as it was', async () => {
    // Renders nothing rather than an empty state: the reader did not
    // ask for this block, and a ticket nobody drew for should read the
    // way it always did.
    render(<LatestView taskId="empty-task" />)

    await waitFor(() => expect(screen.queryByText(/Service topology/)).toBeNull())
    expect(screen.queryByRole('button')).toBeNull()
  })
})
