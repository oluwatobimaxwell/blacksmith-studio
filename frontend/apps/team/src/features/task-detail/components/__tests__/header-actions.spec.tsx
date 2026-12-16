import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { HeaderActions } from '../header-actions'

vi.mock('@/shared/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/hooks')>()),
  useTaskDeletePrompt: () => ({
    canDelete: () => false,
    open: vi.fn(),
    dialog: null,
  }),
}))

// What reaches the clipboard is the serialiser's business, and it has
// its own tests. What this file checks is that the menu offers the
// action and hands it the right ticket — spied at that seam because
// user-event installs its own `navigator.clipboard` stub lazily, so a
// spy planted on the real one reads zero calls for a copy that did
// happen.
const asMarkdown = vi.hoisted(() => vi.fn(() => '# stub'))
vi.mock('../../utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils')>()),
  taskAsMarkdown: asMarkdown,
}))

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    code: 'ATL-7',
    title: 'Add the reviews endpoint',
    description: '## Context\n\nRestaurants collect reviews.',
    ...over,
  } as Task
}

async function openMenu(over: Partial<Task> = {}) {
  asMarkdown.mockClear()
  // The menu marks its labels `pointer-events: none` while it animates
  // open, which the default checker refuses to click through even once
  // it has settled.
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  const subject = task(over)
  render(<HeaderActions task={subject} />)
  await user.click(screen.getByRole('button', { name: 'Task actions' }))
  return { user, subject }
}

describe('HeaderActions · copying the ticket', () => {
  it('should offer the whole ticket alongside the link and the code', async () => {
    await openMenu()

    expect(await screen.findByText('Copy task as Markdown')).toBeInTheDocument()
    expect(screen.getByText('Copy link to this task')).toBeInTheDocument()
    expect(screen.getByText('Copy task code')).toBeInTheDocument()
  })

  it('should serialise this ticket when the option is taken', async () => {
    const { user, subject } = await openMenu()

    await user.click(await screen.findByText('Copy task as Markdown'))

    await waitFor(() => expect(asMarkdown).toHaveBeenCalledWith(subject))
  })

  it('should leave the code option copying the code alone', async () => {
    // Two separate affordances on purpose — somebody quoting a ticket
    // number does not want the brief pasted with it.
    const { user } = await openMenu()

    await user.click(await screen.findByText('Copy task code'))

    expect(asMarkdown).not.toHaveBeenCalled()
  })
})

describe('HeaderActions · moving the ticket', () => {
  it('should offer moving it to someone who may, and hand them the dialog', async () => {
    const onMove = vi.fn()
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<HeaderActions task={task()} onMove={onMove} />)
    await user.click(screen.getByRole('button', { name: 'Task actions' }))

    await user.click(await screen.findByText('Move task'))

    expect(onMove).toHaveBeenCalled()
  })

  it('should not offer it to anyone else', async () => {
    await openMenu()

    expect(await screen.findByText('Copy task code')).toBeInTheDocument()
    expect(screen.queryByText('Move task')).not.toBeInTheDocument()
  })
})
