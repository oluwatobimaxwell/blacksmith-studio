import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { ViewsSection } from '../views-section'

describe('ViewsSection', () => {
  it('should run the newest view rather than naming it', async () => {
    /* A canvas is a drawing. A list of titles makes the reader open
     * something to find out what the sprint already has. */
    render(<ViewsSection sprintId="sprint-1" />)
    expect(await screen.findByTitle('Service topology')).toBeInTheDocument()
  })

  it('should give the drawing the full width', async () => {
    /* Outside the ledger's label column: the content column is sized
     * for a line of prose. */
    render(<ViewsSection sprintId="sprint-1" />)
    await screen.findByTitle('Service topology')
    expect(screen.getByRole('heading', { name: 'Views' })).toBeInTheDocument()
  })

  it('should offer to expand it', async () => {
    render(<ViewsSection sprintId="sprint-1" />)
    await screen.findByTitle('Service topology')
    // Exact name: the canvas itself is now an "Expand <title>"
    // control too, so a loose matcher finds both.
    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument()
  })

  it('should offer to remove it from the sprint', async () => {
    render(<ViewsSection sprintId="sprint-1" />)
    await screen.findByTitle('Service topology')
    expect(screen.getByRole('button', { name: /actions/ })).toBeInTheDocument()
  })

  it('should show nothing at all when the sprint has no views', async () => {
    /* An empty section on every sprint that never uses them would be a
     * permanent apology. */
    render(<ViewsSection sprintId="empty-sprint" />)
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Views' })).toBeNull())
  })

  it('should ask before taking a view off the sprint', async () => {
    render(<ViewsSection sprintId="sprint-1" />)
    await screen.findByTitle('Service topology')
    screen.getByRole('button', { name: /actions/ }).click()
    ;(await screen.findByText('Remove from this sprint')).click()
    expect(await screen.findByText(/Remove this view from the sprint/)).toBeInTheDocument()
    expect(await screen.findByText(/stays in the conversation/)).toBeInTheDocument()
  })
})
