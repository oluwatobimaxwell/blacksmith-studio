import { taskTarget } from '@/api/hooks/chat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { TaskRun } from '@blacksmith/api'
import { http, HttpResponse } from 'msw'
import { server } from '@/__tests__/mocks/server'
import { putFile } from '@blacksmith/common/utils'
import { checklist, qaActions, qaCase } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { useQaCaseActions } from '@/shared/components/qa-checklist'
import { QaChecklistCard } from '../components/qa/qa-checklist-card'
import { QaContext } from '../components/qa/qa-context'
import type { StudioQa } from '../hooks/use-studio-qa'

vi.mock('@blacksmith/common/utils', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/common/utils')>()),
  putFile: vi.fn().mockResolvedValue(undefined),
  UPLOAD_CANCELLED: 'AbortError',
}))

vi.mock('@/shared/components/qa-checklist/hooks/use-qa-case-actions', () => ({ useQaCaseActions: vi.fn() }))

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function qa(over: Partial<StudioQa> = {}): StudioQa {
  return { ...checklist(), target: taskTarget('task-1'), latestRunId: 'r2', qaName: 'Farah', ...over }
}

function show(value: StudioQa, runId = 'r2') {
  const run = { id: runId, message: 'Wrote 2 test cases.' } as TaskRun
  render(
    <QaContext.Provider value={value}>
      <QaChecklistCard run={run} />
    </QaContext.Provider>,
  )
}

describe('QaChecklistCard', () => {
  let actions = qaActions()
  beforeEach(() => {
    actions = qaActions()
    vi.mocked(useQaCaseActions).mockReturnValue(actions)
  })

  it('should list the cases and how many have passed', () => {
    show(qa())

    expect(screen.getByText('Case a')).toBeInTheDocument()
    expect(screen.getByText('1 of 2 passed · 1 to test')).toBeInTheDocument()
  })

  it('should fold the cases away and open them again', async () => {
    show(qa())

    await userEvent.click(screen.getByRole('button', { name: /Test cases, hide them/ }))
    expect(screen.queryByText('Case b')).not.toBeInTheDocument()
    expect(screen.getByText('1 of 2 passed · 1 to test')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Test cases, show them/ }))
    expect(screen.getByText('Case b')).toBeInTheDocument()
  })

  it('should open a case whole in a drawer, as the Test cases tab does', async () => {
    show(qa())

    await userEvent.click(screen.getByText('Case a'))

    expect(await screen.findByRole('dialog', { name: 'Test case' })).toBeInTheDocument()
  })

  it('should mark a case passed in one click', async () => {
    show(qa())

    await userEvent.click(screen.getAllByRole('button', { name: /^Passed$/ })[1]!)

    expect(actions.pass).toHaveBeenCalledWith('b')
  })

  it('should clear a pass when it is pressed again', async () => {
    show(qa())

    await userEvent.click(screen.getAllByRole('button', { name: /^Passed$/ })[0]!)

    expect(actions.clear).toHaveBeenCalledWith('a')
  })

  it('should ask what went wrong, in a drawer, before marking a case failed', async () => {
    const value = qa()
    show(value)

    await userEvent.click(screen.getAllByRole('button', { name: /^Failed$/ })[1]!)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Mark failed' })).toBeDisabled()
    await userEvent.type(within(dialog).getByLabelText('What went wrong'), 'Nothing saved.')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark failed' }))

    expect(actions.markWith).toHaveBeenCalledWith(
      'b',
      'failed',
      { note: 'Nothing saved.', uploadIds: [] },
      expect.any(Function),
    )
  })

  it('should upload evidence as it is picked, and mark failed with it', async () => {
    server.use(
      http.post(`${API}/api/uploads/`, () =>
        HttpResponse.json(
          { upload_id: 'up-1', put_url: 'https://bucket.test/x', headers: {}, expires_at: '' },
          { status: 201 },
        ),
      ),
    )
    const value = qa()
    show(value)
    await userEvent.click(screen.getAllByRole('button', { name: /^Failed$/ })[1]!)
    const dialog = await screen.findByRole('dialog')

    await userEvent.upload(
      within(dialog).getByLabelText('Choose files'),
      new File(['x'], 'broken.png', { type: 'image/png' }),
    )
    await userEvent.type(within(dialog).getByLabelText('What went wrong'), 'Nothing saved.')
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Mark failed' })).toBeEnabled())
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark failed' }))

    expect(vi.mocked(putFile)).toHaveBeenCalledWith('https://bucket.test/x', expect.any(File), expect.anything())
    expect(actions.markWith).toHaveBeenCalledWith(
      'b',
      'failed',
      { note: 'Nothing saved.', uploadIds: ['up-1'] },
      expect.any(Function),
    )
  })

  it('should offer to attach evidence of the failure', async () => {
    show(qa())

    await userEvent.click(screen.getAllByRole('button', { name: /^Failed$/ })[1]!)

    expect(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Choose files' })).toBeInTheDocument()
  })

  it('should say when everything has passed', () => {
    show(qa({ progress: { total: 2, passed: 2, failed: 0, left: 0 } }))

    expect(screen.getByText(/All 2 passed/)).toBeInTheDocument()
  })

  it('should show an earlier round as what it wrote', () => {
    show(qa(), 'r1')

    expect(screen.getByText('Wrote 2 test cases.')).toBeInTheDocument()
    expect(screen.queryByText('Case a')).not.toBeInTheDocument()
  })

  it('should leave marking and adding out when the ticket cannot be marked', () => {
    show(qa({ canMark: false }))

    expect(screen.queryByRole('button', { name: /^Passed$/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Add a test case')).not.toBeInTheDocument()
  })

  it('should run the ticket cases first, then the regression checks', () => {
    show(qa({ cases: [qaCase('r', { kind: 'regression', title: 'Resume still works' }), qaCase('t')] }))

    const text = document.body.textContent ?? ''
    expect(text.indexOf('From the ticket')).toBeLessThan(text.indexOf('Regression checks'))
    expect(text.indexOf('Case t')).toBeLessThan(text.indexOf('Resume still works'))
  })

  it('should show each case on one line, leaving where it is done and what should happen to the case itself', () => {
    show(qa({ cases: [qaCase('a', { expected: 'The draft is still there.', where: '/settings' })] }))

    expect(screen.queryByText('The draft is still there.')).not.toBeInTheDocument()
    expect(screen.queryByText('/settings')).not.toBeInTheDocument()
    expect(screen.getByText('Not tested')).toBeInTheDocument()
  })

  it('should say what the round wrote, rather than break, in a chat drawn outside a studio', () => {
    render(<QaChecklistCard run={{ id: 'r2', message: 'Wrote 2 test cases.' } as TaskRun} />)

    expect(screen.getByText('Wrote 2 test cases.')).toBeInTheDocument()
  })
})
