import { taskTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { Conversation } from '../components/conversation'
import { QaContext } from '../../qa/components/qa/qa-context'
import { buildTimeline } from '../utils/build-timeline'
import { type RunWaiting } from '../utils/run-waiting'
import { message, run } from '../../__tests__/fixtures'
import { checklist } from '@/shared/components/qa-checklist/__tests__/fixtures'

const CAST = {
  owner: { name: 'Ada Obi', avatarUrl: null },
  teammate: { name: 'Maya', avatarUrl: null },
  qa: { name: 'Farah', avatarUrl: null },
}

function show(
  input: Partial<Parameters<typeof buildTimeline>[0]>,
  { onSelect = vi.fn(), waiting = null as RunWaiting | null } = {},
) {
  const items = buildTimeline({ runs: [], messages: [], typing: {}, ...input })
  render(
    <QaContext.Provider value={{ ...checklist(), target: taskTarget('t'), latestRunId: 'q', qaName: 'Farah' }}>
      <Conversation
        items={items}
        cast={CAST}
        currentUserId={7}
        prUrl="https://github.com/o/r/pull/3"
        waiting={waiting}
        selectedId={null}
        onSelect={onSelect}
        outbox={{ retry: vi.fn(), discard: vi.fn() }}
      />
    </QaContext.Provider>,
  )
  return onSelect
}

/** Opens every fold of steps, as a person would to see each call. */
async function openFolds() {
  for (const fold of screen.queryAllByRole('button', { expanded: false })) await userEvent.click(fold)
}

/** A turn waiting for an agent computer since half past ten. */
const WAITING = { reason: '', since: '2026-12-30T10:30:00Z', projectId: 'p1', isTryingAgain: false }

describe('Conversation', () => {
  it('should show the teammate saying and doing things, in order', async () => {
    show({
      runs: [
        run('a', {
          steps: [
            { seq: 1, line: 'reading `api/views.py`' },
            { seq: 2, line: 'The hook already exists.', kind: 'said' },
            { seq: 3, line: 'editing `api/views.py`' },
          ],
        }),
      ],
    })
    await openFolds()
    const lines = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    expect(lines).toEqual(expect.arrayContaining([expect.stringMatching(/views\.py/)]))
    expect(screen.getByText('The hook already exists.')).toBeInTheDocument()
    expect(screen.getAllByText('views.py')).toHaveLength(2)
  })

  it('should show the developer’s message as theirs', () => {
    show({
      messages: [
        message('Add a logout button', '2026-09-24T09:59:00Z', { author: { id: 7, name: 'Ada Obi' } as never }),
      ],
    })

    expect(screen.getByText('Add a logout button')).toBeInTheDocument()
    expect(screen.getByText(/^You ·/)).toBeInTheDocument()
  })

  it('should show a skill the developer ran as its command', () => {
    show({ messages: [message('/code-review the auth part', '2026-09-24T09:59:00Z')] })

    expect(screen.getByText('/code-review')).toBeInTheDocument()
    expect(screen.getByText(/the auth part/)).toBeInTheDocument()
  })

  it('should show the files sent with a message, each to open', () => {
    const attachments = [
      { id: 'f1', original_name: 'error.log', content_type: 'text/plain', size: 120, url: 'https://b/error.log' },
    ]
    show({ messages: [message('Why this?', '2026-09-24T09:59:00Z', { attachments } as never)] })

    expect(screen.getByRole('button', { name: 'View error.log' })).toBeInTheDocument()
  })

  it('should show the teammate about to read a message no turn has read yet', () => {
    show({ messages: [message('Add a logout button', '2026-09-24T09:59:00Z')] })

    expect(screen.getByText(/^Maya is/)).toBeInTheDocument()
  })

  it('should not, while the turn waits for a machine', () => {
    show(
      { messages: [message('Add a logout button', '2026-09-24T09:59:00Z')] },
      { waiting: { ...WAITING, reason: 'x' } },
    )

    expect(screen.queryByText(/^Maya is/)).not.toBeInTheDocument()
  })

  it('should not, once a turn has read it', () => {
    show({
      messages: [message('Add a logout button', '2026-09-24T09:59:00Z', { delivered_at: '2026-09-24T10:00:00Z' })],
    })

    expect(screen.queryByText(/^Maya is/)).not.toBeInTheDocument()
  })

  it('should open a changed file in the panel when its line is clicked', async () => {
    const onSelect = show({ runs: [run('a', { steps: [{ seq: 1, line: 'editing `api/views.py`' }] })] })

    await openFolds()
    // The fold says the same as its line; the line comes after it.
    await userEvent.click(screen.getAllByRole('button', { name: /views\.py/ }).at(-1)!)

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ type: 'edit', id: 'a:1' }))
  })

  it('should open a read in the panel as the work it was part of', async () => {
    const onSelect = show({ runs: [run('a', { steps: [{ seq: 1, line: 'reading `api/views.py`' }] })] })

    await openFolds()
    // The fold says the same as its line; the line comes after it.
    await userEvent.click(screen.getAllByRole('button', { name: /views\.py/ }).at(-1)!)

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ type: 'work', id: 'a:1' }))
  })

  it('should show every tool call of a finished reply as its own line once its fold is opened', async () => {
    show({
      runs: [
        run('a', {
          steps: [
            { seq: 1, line: 'reading `a.py`' },
            { seq: 2, line: 'It needs a guard.', kind: 'said' },
            { seq: 3, line: 'editing `b.py`' },
          ],
        }),
      ],
    })

    await openFolds()
    expect(screen.getByText('a.py')).toBeInTheDocument()
    expect(screen.getByText('It needs a guard.')).toBeInTheDocument()
    expect(screen.getByText('b.py')).toBeInTheDocument()
  })

  it('should show a session waiting for a message as nothing at work', () => {
    show({
      runs: [
        run('a', {
          state: 'running',
          phase: 'ready' as never,
          ended_at: null,
          steps: [{ seq: 1, line: 'Done.', kind: 'said' }],
        }),
      ],
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('Done.')).toBeInTheDocument()
  })

  it('should say the sandbox is being set up while the session prepares', () => {
    show({ runs: [run('a', { state: 'running', phase: 'preparing', ended_at: null, steps: [] })] })

    expect(screen.getByText('Setting up the sandbox…')).toBeInTheDocument()
  })

  it('should say why a queued session is waiting, rather than spin', () => {
    show(
      { runs: [run('a', { state: 'queued', ended_at: null, steps: [] })] },
      { waiting: { ...WAITING, reason: 'Maya is finishing TFNFIO-002 first.' } },
    )

    expect(screen.getByText('Waiting for an agent computer')).toBeInTheDocument()
    expect(screen.getByText('Maya is finishing TFNFIO-002 first.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'See sandboxes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })

  it('should offer to ask again now when every machine is busy', async () => {
    const onTryAgain = vi.fn()
    show(
      { runs: [run('a', { state: 'queued', ended_at: null, steps: [] })] },
      { waiting: { ...WAITING, reason: 'All machines are busy right now.', onTryAgain } },
    )

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(onTryAgain).toHaveBeenCalled()
  })

  it('should show the pull request a run opened', () => {
    show({ runs: [run('p', { kind: 'pull_request', pr_number: 5, steps: [{ seq: 1, line: 'reading `a.py`' }] })] })

    expect(screen.getByText(/Opened pull request #5/)).toBeInTheDocument()
  })

  it('should show the QA engineer’s turn as hers, ending on the test cases', () => {
    show({ runs: [run('q', { kind: 'qa', message: 'Wrote 2 test cases.' })] })

    expect(screen.getByText('Farah')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Test cases/ })).toBeInTheDocument()
  })

  it('should say how a turn that was stopped ended', () => {
    show({ runs: [run('a', { state: 'cancelled', message: 'Stopped before it finished.' })] })

    expect(screen.getByRole('img', { name: 'Stopped' })).toBeInTheDocument()
    expect(screen.getByText('Stopped before it finished.')).toBeInTheDocument()
  })
})
