import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { TicketPickerPanel } from '../components/ticket-picker-panel'
import { useTicketPicker } from '../hooks/use-ticket-picker'
import { useOpenTickets } from '@/api/hooks/tasks'

vi.mock('@/api/hooks/tasks', () => ({ useOpenTickets: vi.fn() }))
vi.mock('@blacksmith/common/queries/project-members', () => ({
  useProjectMembers: () => ({
    data: [{ user: { id: 7, name: 'Tobi Ade', avatar_url: '' } }, { user: { id: 8, name: 'Ada Obi', avatar_url: '' } }],
  }),
}))
vi.mock('@blacksmith/common/hooks', async (original) => ({
  ...(await original<typeof import('@blacksmith/common/hooks')>()),
  useMe: () => ({ data: { id: 7 } }),
}))

const task = (id: string, code: string, title: string) => ({ id, code, title, status: 'todo' })
const mineList = [task('t1', 'S1-004', 'Add the logout button')]
const allList = [...mineList, task('t2', 'S1-007', 'Show the version')]

const openAll = vi.fn()

/** The panel as the `+` menu shows it, with the count its row carries. */
function TicketPicker({ onPick }: { onPick: (ticket: unknown) => void }) {
  const picker = useTicketPicker('p1', true, true, true)
  return (
    <>
      <output aria-label="Open tickets">{picker.count}</output>
      <TicketPickerPanel search={picker.search} onPick={onPick} onOpenAll={openAll} onClose={vi.fn()} />
    </>
  )
}

describe('TicketPickerPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(useOpenTickets).mockImplementation(({ assigneeUserId }) => {
      const results = assigneeUserId === 7 ? mineList : allList
      return { data: { count: results.length, results }, isLoading: false } as never
    })
  })

  it('should count your open tickets while it lists yours, and list yours first', async () => {
    render(<TicketPicker onPick={vi.fn()} />)

    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('1')

    expect(await screen.findByText('Add the logout button')).toBeInTheDocument()
    expect(screen.queryByText('Show the version')).not.toBeInTheDocument()
  })

  it("should list and count everyone's open tickets once switched, and pick one", async () => {
    const onPick = vi.fn()
    render(<TicketPicker onPick={onPick} />)

    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('1')
    await userEvent.click(await screen.findByRole('button', { name: 'Whose tickets: You' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Anyone' }))
    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('2')
    await userEvent.click(await screen.findByText('Show the version'))

    expect(onPick).toHaveBeenCalledWith({ key: 't2', id: 't2', code: 'S1-007', title: 'Show the version' })
  })

  it("should remember the choice of everyone's tickets the next time", async () => {
    const first = render(<TicketPicker onPick={vi.fn()} />)
    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('1')
    await userEvent.click(await screen.findByRole('button', { name: 'Whose tickets: You' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Anyone' }))
    first.unmount()

    render(<TicketPicker onPick={vi.fn()} />)
    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('2')

    expect(await screen.findByText('Show the version')).toBeInTheDocument()
  })

  it("should open the chat's Tickets tab from its foot", async () => {
    render(<TicketPicker onPick={vi.fn()} />)

    expect(screen.getByRole('status', { name: 'Open tickets' })).toHaveTextContent('1')

    await userEvent.click(await screen.findByRole('button', { name: 'All tickets' }))
    expect(openAll).toHaveBeenCalled()
  })
})
