import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { DrawerPanel } from '@blacksmith/ui-kit'
import { render } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { qaRecord } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { TaskCaseDrawer } from '../task-case-drawer'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

describe('TaskCaseDrawer', () => {
  it("should open over the ticket's drawer, and close back onto it", async () => {
    server.use(
      http.get(`${API}/api/tasks/:id/qa/cases/:caseId/`, () =>
        HttpResponse.json(qaRecord('t1', { title: 'Saves the draft' })),
      ),
    )
    const onClose = vi.fn()
    const ticket = (caseId: string | null) => (
      <DrawerPanel isOpen onClose={vi.fn()} title="The ticket">
        <TaskCaseDrawer taskId="task-1" caseId={caseId} onSelectCase={vi.fn()} onClose={onClose} />
      </DrawerPanel>
    )
    const { rerender } = render(ticket(null))
    await screen.findByRole('dialog')
    rerender(ticket('t1'))

    // Drawn last, it is the one on top: the one a reader and a screen reader are on.
    const top = await screen.findByRole('dialog', { name: 'Test case' })
    const dialogs = screen.getAllByRole('dialog', { hidden: true })
    expect(dialogs).toHaveLength(2)
    expect(dialogs[1]).toBe(top)
    expect(await within(top).findByText('Saves the draft')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('should stay shut while no case is open', () => {
    render(<TaskCaseDrawer taskId="task-1" caseId={null} onSelectCase={vi.fn()} onClose={vi.fn()} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
