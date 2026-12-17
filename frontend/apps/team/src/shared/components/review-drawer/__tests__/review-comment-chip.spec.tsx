/**
 * The reviewer's comment, and the way through to what they are doing.
 *
 * A reader who has just read "I've left notes on the PR" is already
 * asking whether it is still going, and the strip that answers is at
 * the top of the window behind everything they scrolled past. So the
 * state is on the comment, and so is the click.
 *
 * Driven through the real thread rather than the chip alone: the
 * interesting part is the wiring — a generic comment list, a task
 * that knows its reviews, and a drawer owned by neither.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { http, HttpResponse } from 'msw'
import { server } from '@/__tests__/mocks/server'
import { PROJECT_ID, paginated } from '@/__tests__/mocks/fixtures'
import { CommentSystem } from '@blacksmith/common'
import { ReviewCommentChip, ReviewDrawerProvider } from '@blacksmith/common/review-drawer'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TASK_ID = 'task-1'

/** The staff engineer, as the by-role handler resolves them. */
const LARS = {
  id: 'agent:lars',
  kind: 'agent',
  name: 'Lars',
  initials: 'L',
  avatar_url: '',
  email: 'info@theblacksmith.studio',
}

const APPRENTICE = {
  id: '1',
  kind: 'user',
  name: 'Ada',
  initials: 'A',
  avatar_url: '',
  email: 'ada@example.com',
}

function comment(over: Record<string, unknown> = {}) {
  return {
    id: 'comment-1',
    subject_type: 'task',
    subject_id: TASK_ID,
    author_user: null,
    author_agent_slug: 'lars',
    author: LARS,
    body: "I've left some notes on the pull request.",
    is_deleted: false,
    deleted_at: null,
    edited_at: null,
    created_at: COMMENTED_AT,
    updated_at: COMMENTED_AT,
    ...over,
  }
}

function review(over: Record<string, unknown> = {}) {
  return {
    pr_number: 128,
    task_id: TASK_ID,
    sprint_id: 'sprint-1',
    state: 'reviewing',
    since: null,
    ...over,
  }
}

const COMMENTED_AT = '2026-09-21T10:00:00.000Z'

function round(over: Record<string, unknown> = {}) {
  return {
    id: 'round-1',
    commit_sha: 'a'.repeat(40),
    result: 'changes_requested',
    summary_text: 'Two things to fix before this lands.',
    findings: [
      {
        file: 'src/booking.ts',
        line: 42,
        severity: 'high',
        summary: 'The slot is read before it is locked.',
        failure_scenario: 'Two people book the same slot.',
        things_to_learn: '',
      },
    ],
    findings_total: 1,
    findings_by_severity: { high: 1 },
    // Written seconds after the comment that announced it, which is
    // the whole basis of the pairing.
    posted_at: '2026-09-21T10:00:12.000Z',
    ...over,
  }
}

function serve(comments: unknown[], reviews: unknown[], rounds: unknown[] = []) {
  server.use(
    http.get(`${API_URL}/api/comments/task/:subjectId/`, () => HttpResponse.json(paginated(comments))),
    http.get(`${API_URL}/api/github/projects/:id/active-reviews`, () =>
      HttpResponse.json({ project_id: PROJECT_ID, reviews }),
    ),
    http.get(`${API_URL}/api/tasks/:id/reviews/`, () => HttpResponse.json(rounds)),
  )
}

function renderThread() {
  return render(
    <ReviewDrawerProvider projectId={PROJECT_ID} taskHref={() => '/task'}>
      <CommentSystem
        subjectType="task"
        subjectId={TASK_ID}
        currentUserId={null}
        renderAuthorAccessory={(c) => <ReviewCommentChip comment={c} taskId={TASK_ID} />}
      />
    </ReviewDrawerProvider>,
  )
}

describe('ReviewCommentChip', () => {
  it('should say what the reviewer is doing on their own comment', async () => {
    serve([comment()], [review()])
    renderThread()

    expect(await screen.findByRole('button', { name: /reading the change/i })).toBeInTheDocument()
  })

  it('should open the drawer from the comment', async () => {
    // The whole point: the strip is off-screen by the time anybody is
    // reading the thread.
    serve([comment()], [review()])
    const { user } = renderThread()

    await user.click(await screen.findByRole('button', { name: /reading the change/i }))

    expect(await screen.findByText(/one review running/i)).toBeInTheDocument()
    expect(screen.getByText('PR #128')).toBeInTheDocument()
  })

  it('should tell waiting apart from reading', async () => {
    serve([comment()], [review({ state: 'queued' })])
    renderThread()

    expect(await screen.findByRole('button', { name: /waiting to start/i })).toBeInTheDocument()
  })

  it('should offer the finished pass once nothing is running', async () => {
    serve([comment()], [], [round()])
    renderThread()

    expect(await screen.findByRole('button', { name: /changes requested/i })).toBeInTheDocument()
  })

  it('should open that pass on its own findings', async () => {
    serve([comment()], [], [round()])
    const { user } = renderThread()

    await user.click(await screen.findByRole('button', { name: /changes requested/i }))

    expect(await screen.findByText(/two things to fix/i)).toBeInTheDocument()
    expect(screen.getByText(/slot is read before it is locked/i)).toBeInTheDocument()
  })

  it('should prefer a running review over a finished one', async () => {
    // Somebody clicking while a pass is in flight is asking what it is
    // doing now, not what the last one concluded.
    serve([comment()], [review()], [round()])
    renderThread()

    expect(await screen.findByRole('button', { name: /reading the change/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /changes requested/i })).not.toBeInTheDocument()
  })

  it('should leave a comment nowhere near a pass alone', async () => {
    // Nothing links a comment to a round, so the pairing is the clock.
    // A refusal posted on a transition hours from the last pass is not
    // about that pass, and must not offer a way into it.
    serve(
      [comment({ body: 'This pull request is still a draft.' })],
      [],
      [round({ posted_at: '2026-09-21T06:00:00.000Z' })],
    )
    renderThread()

    expect(await screen.findByText(/still a draft/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /changes requested/i })).not.toBeInTheDocument()
  })

  it('should leave an old thread alone when there is no pass at all', async () => {
    serve([comment()], [], [])
    renderThread()

    expect(await screen.findByText(/left some notes/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reading the change/i })).not.toBeInTheDocument()
  })

  it('should not mark a comment somebody else wrote', async () => {
    serve([comment({ author: APPRENTICE, author_agent_slug: null })], [review()])
    renderThread()

    expect(await screen.findByText(/left some notes/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reading the change/i })).not.toBeInTheDocument()
  })

  it('should not mark a review of a different task', async () => {
    serve([comment()], [review({ task_id: 'task-2' })])
    renderThread()

    expect(await screen.findByText(/left some notes/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reading the change/i })).not.toBeInTheDocument()
  })
})
