import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import type { Sprint, Task } from '@blacksmith/api'
import { SprintNextAction } from '../sprint-next-action'
import { canCompleteSprint } from '../../utils'

const unmerged = vi.hoisted(() => ({ tasks: [] as Task[] }))

beforeEach(() => {
  unmerged.tasks = []
})

// The ladder is what is under test, not the fetch behind one of its
// rungs — and left real it also puts an unhandled `/api/tasks` request
// through every case in this file.
vi.mock('../../hooks/use-unmerged-work', () => ({
  useUnmergedWork: () => unmerged.tasks,
}))

interface Counts {
  total: number
  completed: number
  cancelled: number
}

function sprint(status: Sprint['status'], counts: Counts): Sprint {
  return {
    id: 's1',
    number: 3,
    name: 'Sprint 03',
    status,
    task_counts: counts,
  } as unknown as Sprint
}

const ALL_DONE = { total: 4, completed: 4, cancelled: 0 }
const ONE_OPEN = { total: 4, completed: 3, cancelled: 0 }
const EMPTY = { total: 0, completed: 0, cancelled: 0 }

const COMPLETION_COPY =
  'Every task on this sprint is done. Closing it stamps the wrap-up ' +
  'and moves the team on to the next cycle. You can still reopen ' +
  'tasks if you change your mind.'

function renderAction(s: Sprint, over: Partial<Parameters<typeof SprintNextAction>[0]> = {}) {
  return render(
    <SprintNextAction
      sprint={s}
      onStartSprint={vi.fn()}
      isStartingSprint={false}
      canCompleteSprint={canCompleteSprint(s)}
      onCompleteSprint={vi.fn()}
      isCompletingSprint={false}
      {...over}
    />,
  )
}

describe('SprintNextAction · completing a sprint', () => {
  it('should offer the wrap-up once the last task is done', () => {
    renderAction(sprint('active', ALL_DONE))

    expect(screen.getByText('Complete Sprint 03?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /complete sprint/i })).toBeInTheDocument()
  })

  it('should carry the wording the dialog used to carry', () => {
    /* The dialog is gone, not its copy — the reader who relied on
     * "you can still reopen tasks" still needs to be told. Compared
     * against the rendered text so a wrapped string literal in the
     * source cannot quietly drop a space. */
    renderAction(sprint('active', ALL_DONE))

    expect(screen.getByText(COMPLETION_COPY)).toBeInTheDocument()
  })

  it('should say it in place rather than over the page', () => {
    /* The whole point of the change: finishing the last task raises
     * nothing over the board the reader just cleared. */
    renderAction(sprint('active', ALL_DONE))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('should announce itself when it arrives mid-page', async () => {
    /* It appears while the reader is looking at the board, so a
     * screen reader has to read it out rather than wait to be
     * tabbed into. The region lands empty and the words follow, so
     * that what reaches the reader is a change to it. */
    renderAction(sprint('active', ALL_DONE))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Complete Sprint 03?'))
  })

  it('should put the action in reading order for the keyboard', async () => {
    const { user } = renderAction(sprint('active', ALL_DONE))
    const complete = screen.getByRole('button', { name: /complete sprint/i })

    await user.tab()

    expect(complete).toHaveFocus()
  })

  it('should put the wrap-up one action away', async () => {
    /* Same destination as the dialog it replaced, reached the way
     * the start-sprint banner reaches its own: one click here, and
     * `SprintDialogs` confirms it. */
    const onCompleteSprint = vi.fn()
    const { user } = renderAction(sprint('active', ALL_DONE), {
      onCompleteSprint,
    })

    await user.click(screen.getByRole('button', { name: /complete sprint/i }))

    expect(onCompleteSprint).toHaveBeenCalledOnce()
  })

  it('should stay quiet while any task is still open', () => {
    renderAction(sprint('active', ONE_OPEN))

    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()
  })

  it('should stay quiet on a sprint nobody has worked', () => {
    /* An empty sprint is not finished, it is empty — offering to
     * wrap it up would read as praise for doing nothing. */
    renderAction(sprint('active', EMPTY))

    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()
  })

  it('should stay quiet on a sprint that was already closed', () => {
    /* Arriving at a completed sprint is not the moment of finishing
     * it, and the transition is spent. */
    renderAction(sprint('completed', ALL_DONE))

    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()
  })

  it('should arrive without disturbing what is on the page', async () => {
    /* The counts change under the reader when the last task saves.
     * The banner has to appear beside the board, not by way of
     * anything below it being torn down and rebuilt. */
    function Harness() {
      const [counts, setCounts] = useState<Counts>(ONE_OPEN)
      const s = sprint('active', counts)
      return (
        <>
          <SprintNextAction
            sprint={s}
            onStartSprint={vi.fn()}
            isStartingSprint={false}
            canCompleteSprint={canCompleteSprint(s)}
            onCompleteSprint={vi.fn()}
            isCompletingSprint={false}
          />
          <button type="button" onClick={() => setCounts(ALL_DONE)}>
            Finish the last one
          </button>
          <div data-testid="board">the task list</div>
        </>
      )
    }
    const { user } = render(<Harness />)
    const boardBefore = screen.getByTestId('board')

    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Finish the last one' }))

    expect(screen.getByText('Complete Sprint 03?')).toBeInTheDocument()
    expect(screen.getByTestId('board')).toBe(boardBefore)
  })
})

function unmergedTask(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    code: 'S03-004',
    status: 'done',
    github_pr_number: 41,
    github_pr_url: 'https://github.com/o/r/pull/41',
    pull_request_status: 'open',
    ...over,
  } as Task
}

describe('SprintNextAction · work that never merged', () => {
  it('should warn when a done ticket has an unmerged PR', () => {
    unmerged.tasks = [unmergedTask()]

    renderAction(sprint('active', ONE_OPEN))

    expect(screen.getByText('One ticket is done but not merged')).toBeInTheDocument()
  })

  it('should stay quiet once everything has merged', () => {
    renderAction(sprint('active', ONE_OPEN))

    expect(screen.queryByText(/done but not merged/i)).toBeNull()
  })

  it('should name the tickets rather than count them', () => {
    /* "Two tickets" sends the reader to the board to work out which,
     * which is the errand the banner exists to save them. */
    unmerged.tasks = [unmergedTask(), unmergedTask({ id: 't2', code: 'S03-009', github_pr_number: 48 })]

    renderAction(sprint('active', ONE_OPEN))

    expect(screen.getByText(/S03-004 \(#41\) and S03-009 \(#48\)/)).toBeInTheDocument()
  })

  it('should link straight to the PR when only one is outstanding', () => {
    unmerged.tasks = [unmergedTask()]

    renderAction(sprint('active', ONE_OPEN))

    expect(screen.getByRole('link', { name: 'Open PR #41' })).toHaveAttribute('href', 'https://github.com/o/r/pull/41')
  })

  it('should re-check the PR with GitHub on demand', async () => {
    /* Merged on GitHub a minute ago is still "open" here until the
     * half-hourly sweep — the button settles it now, and the toast
     * carries the verdict. */
    const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
    let asked = false
    server.use(
      http.post(`${API}/api/tasks/t1/pr/refresh/`, () => {
        asked = true
        return HttpResponse.json(unmergedTask({ pull_request_status: 'merged' }))
      }),
    )
    unmerged.tasks = [unmergedTask()]
    const { user } = renderAction(sprint('active', ONE_OPEN))

    await user.click(screen.getByRole('button', { name: /re-check status/i }))

    await waitFor(() => expect(asked).toBe(true))
    expect(await screen.findByText('PR #41 is merged')).toBeInTheDocument()
  })

  it('should say so when GitHub still calls it open', async () => {
    const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
    server.use(http.post(`${API}/api/tasks/t1/pr/refresh/`, () => HttpResponse.json(unmergedTask())))
    unmerged.tasks = [unmergedTask()]
    const { user } = renderAction(sprint('active', ONE_OPEN))

    await user.click(screen.getByRole('button', { name: /re-check status/i }))

    expect(await screen.findByText('PR #41 is still open on GitHub')).toBeInTheDocument()
  })

  it('should not offer a re-check when several are outstanding', () => {
    /* Same rule as the link: per-ticket controls past one are a menu,
     * and the cards carry the rest. */
    unmerged.tasks = [unmergedTask(), unmergedTask({ id: 't2', code: 'S03-009', github_pr_number: 48 })]

    renderAction(sprint('active', ONE_OPEN))

    expect(screen.queryByRole('button', { name: /re-check/i })).toBeNull()
  })

  it('should not offer a link when several are outstanding', () => {
    /* A row of link buttons is a menu, not a warning. */
    unmerged.tasks = [unmergedTask(), unmergedTask({ id: 't2', code: 'S03-009', github_pr_number: 48 })]

    renderAction(sprint('active', ONE_OPEN))

    expect(screen.queryByRole('link', { name: /open pr/i })).toBeNull()
  })

  it('should outrank the wrap-up', () => {
    /* "Every task on this sprint is done" is not true of work that is
     * not in the repo, and wrapping up on top of it is the mistake
     * worth interrupting. */
    unmerged.tasks = [unmergedTask()]

    renderAction(sprint('active', ALL_DONE))

    expect(screen.getByText(/done but not merged/i)).toBeInTheDocument()
    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()
  })

  it('should keep the wrap-up reachable while it warns', () => {
    /* Warning about something must not strand the transition. */
    unmerged.tasks = [unmergedTask()]

    renderAction(sprint('active', ALL_DONE))

    expect(screen.getByRole('button', { name: /complete sprint/i })).toBeInTheDocument()
  })

  it('should still warn after the sprint has been closed', () => {
    /* Going quiet when the sprint wraps would repeat the bug this
     * fixes, one level up: the warning would stop exactly when the
     * record starts claiming the work shipped. */
    unmerged.tasks = [unmergedTask()]

    renderAction(sprint('completed', ALL_DONE))

    expect(screen.getByText(/done but not merged/i)).toBeInTheDocument()
  })
})

describe('SprintNextAction — proposed sprint', () => {
  it('should not offer a start while the sprint waits for acceptance', () => {
    renderAction({ ...sprint('planned', EMPTY), awaiting_acceptance: true } as Sprint)

    expect(screen.queryByRole('button', { name: /start sprint/i })).not.toBeInTheDocument()
  })

  it('should offer the start once it has been accepted', () => {
    renderAction({ ...sprint('planned', EMPTY), awaiting_acceptance: false } as Sprint)

    expect(screen.getByRole('button', { name: /start sprint/i })).toBeInTheDocument()
  })
})
