/**
 * One review pass, opened.
 *
 * The rounds were recorded from the day reviews existed and had
 * nowhere to go: the task carried one field, so a reader could see
 * *that* changes were requested and never *which*, and the reviewer's
 * words only ever arrived by email. What this holds is that opening a
 * pass reaches them, and that a pass with a lot in it can be worked
 * through rather than only scrolled.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { ReviewFinding, TaskReviewRound } from '@blacksmith/api'
import { ReviewRoundDrawer } from '../review-round-drawer'

function finding(over: Partial<ReviewFinding> = {}): ReviewFinding {
  return {
    file: 'billing/charge.py',
    line: 42,
    severity: 'high',
    summary: 'Retrying a failed charge can bill the customer twice.',
    failure_scenario: 'The provider times out after taking the money.',
    things_to_learn: 'An idempotency key makes a retry safe.',
    ...over,
  } as ReviewFinding
}

function round(over: Partial<TaskReviewRound> = {}): TaskReviewRound {
  return {
    id: 'round-1',
    commit_sha: 'c3f9a1b2c3d4e5f60718293a4b5c6d7e8f901234',
    result: 'changes_requested',
    summary_text: 'The retry path can charge a customer twice.',
    findings: [finding()],
    findings_total: 1,
    findings_by_severity: { high: 1 },
    posted_at: '2026-09-09T15:03:00Z',
    ...over,
  } as TaskReviewRound
}

function open(over: Partial<TaskReviewRound> = {}) {
  return render(<ReviewRoundDrawer round={round(over)} onClose={vi.fn()} />)
}

describe('ReviewRoundDrawer', () => {
  it('should lead with where it is and what is wrong', async () => {
    open()

    expect(await screen.findByText('billing/charge.py:42')).toBeInTheDocument()
    expect(screen.getByText(/bill the customer twice/i)).toBeInTheDocument()
  })

  it('should keep the reasoning folded away until it is asked for', async () => {
    // Four paragraphs per finding is what turned a pass with six of
    // them into a wall somebody scrolled rather than read.
    open()

    expect(await screen.findByText('billing/charge.py:42')).toBeInTheDocument()
    expect(screen.queryByText(/times out after taking the money/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/idempotency key makes a retry safe/i)).not.toBeInTheDocument()
  })

  it('should reach the words that only ever lived on the PR', async () => {
    const { user } = open()

    await user.click(await screen.findByRole('button', { name: /bill the customer twice/i }))

    expect(await screen.findByText(/times out after taking the money/i)).toBeInTheDocument()
    expect(screen.getByText(/idempotency key makes a retry safe/i)).toBeInTheDocument()
  })

  it('should fold a finding back up again', async () => {
    const { user } = open()

    const row = await screen.findByRole('button', {
      name: /bill the customer twice/i,
    })
    await user.click(row)
    expect(await screen.findByText(/times out after taking the money/i)).toBeInTheDocument()

    await user.click(row)
    expect(screen.queryByText(/times out after taking the money/i)).not.toBeInTheDocument()
  })

  it('should not offer a disclosure with nothing behind it', async () => {
    // A finding the reviewer left bare is already fully on screen.
    open({
      findings: [finding({ failure_scenario: '', things_to_learn: '' })],
    })

    const row = await screen.findByText(/bill the customer twice/i)
    expect(row.closest('[aria-expanded]')).toBeNull()
  })

  it('should say which commit it was read at', async () => {
    // A verdict is about one state of the branch, and a reader who has
    // pushed since is owed the chance to notice.
    open()

    expect(await screen.findByText(/read at c3f9a1b/i)).toBeInTheDocument()
  })

  it('should carry the verdict it was opened on', async () => {
    open()

    expect(await screen.findByText('Changes requested')).toBeInTheDocument()
  })

  it('should put the worst findings first', async () => {
    // The model emits them in the order it read the files, which is
    // not the order they matter. Somebody deciding what to fix needs
    // the other one.
    open({
      findings: [
        finding({ severity: 'low', summary: 'Name reads oddly.' }),
        finding({ severity: 'critical', summary: 'Secret is logged.' }),
        finding({ severity: 'medium', summary: 'Retry is unbounded.' }),
      ],
      findings_total: 3,
    })

    const bands = await screen.findAllByText(/^(Critical|Medium|Low)$/)
    expect(bands.map((b) => b.textContent)).toEqual(['Critical', 'Medium', 'Low'])
  })

  it('should band findings of the same weight together', async () => {
    // Six identical red chips down a list say nothing six times. One
    // header with a count says it once.
    open({
      findings: [finding({ summary: 'One.' }), finding({ summary: 'Two.' }), finding({ summary: 'Three.' })],
      findings_total: 3,
    })

    expect(await screen.findByText('3 findings')).toBeInTheDocument()
    expect(screen.getAllByText('High')).toHaveLength(1)
  })

  it('should keep an unrecognised severity in the reviewer own words', async () => {
    // Flattening it to "unknown" would throw away something that
    // still means something to a reader.
    open({
      findings: [finding({ severity: 'nit', summary: 'Spacing.' })],
    })

    expect(await screen.findByText('nit')).toBeInTheDocument()
  })

  it('should sink an unrecognised severity below the ones we rank', async () => {
    open({
      findings: [
        finding({ severity: 'nit', summary: 'Spacing.' }),
        finding({ severity: 'critical', summary: 'Secret is logged.' }),
      ],
      findings_total: 2,
    })

    const bands = await screen.findAllByText(/^(Critical|nit)$/)
    expect(bands.map((b) => b.textContent)).toEqual(['Critical', 'nit'])
  })

  it('should show an approval with nothing to work through', async () => {
    open({
      result: 'approved',
      summary_text: 'Read it end to end. Nothing to fix.',
      findings: [],
      findings_total: 0,
      findings_by_severity: {},
    })

    expect(await screen.findByText(/read it end to end/i)).toBeInTheDocument()
    expect(screen.queryByText(/findings?$/)).not.toBeInTheDocument()
  })

  it('should render nothing until a round is opened', () => {
    render(<ReviewRoundDrawer round={null} onClose={vi.fn()} />)

    expect(screen.queryByText(/code review/i)).not.toBeInTheDocument()
  })
})
