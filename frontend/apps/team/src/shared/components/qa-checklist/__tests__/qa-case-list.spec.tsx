import { sessionTarget, taskTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { QaCaseList } from '../qa-case-list'
import { qaActions, qaCase } from './fixtures'
import { useQaCaseActions } from '../hooks/use-qa-case-actions'

vi.mock('../hooks/use-qa-case-actions', () => ({ useQaCaseActions: vi.fn(() => qaActions()) }))
vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useAddQaCase: () => ({ mutate: vi.fn(), isPending: false }),
}))

const cases = [
  qaCase('a', { result: 'passed' }),
  qaCase('b', { result: 'failed', note: 'Nothing saved.' }),
  qaCase('c'),
  qaCase('d', { kind: 'regression' }),
]

function show(onSelectCase = vi.fn()) {
  vi.mocked(useQaCaseActions).mockReturnValue(qaActions())
  render(
    <QaCaseList target={taskTarget('t1')} cases={cases} canMark selectedCaseId={null} onSelectCase={onSelectCase} />,
  )
  return onSelectCase
}

describe('QaCaseList', () => {
  it('should name the ticket a case checks in a chat, and not on the ticket itself', () => {
    const forTicket = [qaCase('a', { ticket_code: 'LDG-7' })]
    const { unmount } = render(
      <QaCaseList
        target={sessionTarget('p1', 's1')}
        cases={forTicket}
        canMark
        selectedCaseId={null}
        onSelectCase={vi.fn()}
      />,
    )
    expect(screen.getByText('LDG-7')).toBeInTheDocument()
    unmount()

    render(
      <QaCaseList target={taskTarget('t1')} cases={forTicket} canMark selectedCaseId={null} onSelectCase={vi.fn()} />,
    )
    expect(screen.queryByText('LDG-7')).not.toBeInTheDocument()
  })

  it('should narrow the list to one result, keeping each case its number', async () => {
    show()

    await userEvent.click(screen.getByText('Failed 1'))

    expect(screen.getByText('Case b')).toBeInTheDocument()
    expect(screen.queryByText('Case a')).not.toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('should count a group whole, whatever the filter shows', async () => {
    show()

    await userEvent.click(screen.getByText('Failed 1'))

    expect(screen.getByText('1 of 3 passed')).toBeInTheDocument()
  })

  it('should open the first case nobody has tested yet', async () => {
    const onSelectCase = show()

    await userEvent.click(screen.getByRole('button', { name: 'Test next' }))

    expect(onSelectCase).toHaveBeenCalledWith('c')
  })
})
