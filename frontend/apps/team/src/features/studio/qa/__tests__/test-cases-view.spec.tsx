import { taskTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { checklist } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { QaContext } from '../components/qa/qa-context'
import { TestCasesView } from '../components/tests/test-cases-view'

const { openActions } = vi.hoisted(() => ({ openActions: vi.fn() }))
vi.mock('../../composer/components/quick-actions-request-context', () => ({
  useQuickActionsRequestContext: () => ({ open: openActions }),
}))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useMarkQaCase: () => ({ mutate: vi.fn(), isPending: false }),
  useDropQaEvidence: () => ({ mutate: vi.fn(), isPending: false }),
  useAddQaCase: () => ({ mutate: vi.fn(), isPending: false }),
  useChatQaCase: () => ({ qaCase: null, isLoading: true, isMissing: false }),
}))

function show(qa: ReturnType<typeof checklist>) {
  render(
    <QaContext.Provider value={{ ...qa, target: taskTarget('task-1'), latestRunId: null, qaName: 'Farah' }}>
      <TestCasesView />
    </QaContext.Provider>,
  )
}

describe('TestCasesView', () => {
  it('should list the ticket’s test cases, each opening whole in a drawer over the page', async () => {
    show(checklist())

    await userEvent.click(screen.getByText('Case b'))

    expect(await screen.findByRole('dialog', { name: /Test case/ })).toBeInTheDocument()
  })

  const none = () => checklist({ cases: [], canMark: true, progress: { total: 0, passed: 0, failed: 0, left: 0 } })

  it('should say how far the cases have got over the list', () => {
    show(checklist())

    expect(screen.getByRole('heading', { name: 'Test cases' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Test cases passed' })).toBeInTheDocument()
  })

  it('should offer, with none yet, to have the QA engineer write them through their skill, in the chat beside the page', async () => {
    show(none())
    expect(screen.getByText('No test cases yet')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Add test cases/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Ask Farah to write them/ }))

    expect(openActions).toHaveBeenCalledWith('test cases')
  })

  it('should offer, with none yet, to write one in a dialog, and put it away again', async () => {
    show(none())

    await userEvent.click(screen.getByRole('button', { name: /Add test cases/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Write one yourself/ }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Add a test case')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('What it checks')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('should offer no way to add one to whoever cannot mark them', () => {
    show({ ...none(), canMark: false })

    expect(screen.queryByRole('button', { name: /Add test cases/ })).toBeNull()
  })
})
