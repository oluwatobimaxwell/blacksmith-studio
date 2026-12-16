/**
 * The one bar on a page with no rail.
 *
 * With the workspace shell dropped, this row is the only context and
 * the only way out, so what is worth holding is that both are on it.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { CodebaseHeader } from '../components/codebase-header'

function summary(over = {}) {
  return {
    headline: 'Ready',
    detail: '',
    tone: 'success',
    synced: '2h ago',
    commit: 'a1b2c3d',
    branch: 'main',
    canRebuild: true,
    reviewsInFlight: 0,
    rebuild: vi.fn(),
    isRebuilding: false,
    ...over,
  } as never
}

function header(
  over: {
    summaryOver?: object
    areFilesOpen?: boolean
  } = {},
) {
  const onLeave = vi.fn()
  const onToggleFiles = vi.fn()
  render(
    <CodebaseHeader
      summary={summary(over.summaryOver)}
      projectName="Clinic booking"
      repoFullName="octocat/clinic"
      onLeave={onLeave}
      areFilesOpen={over.areFilesOpen ?? true}
      onToggleFiles={onToggleFiles}
    />,
  )
  return { onLeave, onToggleFiles }
}

describe('CodebaseHeader', () => {
  it('should say which project and which repository', () => {
    header()

    expect(screen.getByText('Clinic booking')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /octocat\/clinic/ })).toHaveAttribute(
      'href',
      'https://github.com/octocat/clinic',
    )
  })

  it('should say which copy of the code this is', () => {
    // The page shows a checkout, which can be behind what they just
    // pushed. Saying the commit and when is what keeps that honest.
    header()

    expect(screen.getByText(/a1b2c3d · 2h ago/)).toBeInTheDocument()
  })

  it('should keep a way back, since the rail is gone', async () => {
    const user = userEvent.setup()
    const { onLeave } = header()

    await user.click(screen.getByRole('button', { name: /back to the project/i }))

    expect(onLeave).toHaveBeenCalledTimes(1)
  })

  it('should let them get the tree out of the way, and back', async () => {
    // Collapsing is what gives a long file the whole screen, so the
    // control has to say which state it is in rather than only what
    // it does.
    const user = userEvent.setup()
    const { onToggleFiles } = header()

    await user.click(screen.getByRole('button', { name: /hide the files/i }))

    expect(onToggleFiles).toHaveBeenCalledTimes(1)
  })

  it('should invite them to bring the tree back once it is hidden', () => {
    header({ areFilesOpen: false })

    expect(screen.getByRole('button', { name: /show the files/i })).toBeInTheDocument()
  })

  it('should keep the way out whatever else is on the bar', () => {
    /** The actions moved to the dock; leaving did not, because it is
     *  the only exit from a page with no rail. */
    header({ summaryOver: { canRebuild: false } })

    expect(screen.getByRole('button', { name: /back to the project/i })).toBeInTheDocument()
  })

  it('should not carry the actions that moved to the dock', () => {
    /** Two places to press the same thing is one place too many, and
     *  the bar is context rather than controls. */
    header()

    expect(screen.queryByRole('button', { name: /run it locally/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^map$/i })).not.toBeInTheDocument()
  })

  it('should say which branch this copy is on', () => {
    // The page shows a checkout, not GitHub. Which repository, which
    // branch, which commit and when are one sentence about what is on
    // screen, and the branch was the missing word.
    header()

    expect(screen.getByText('main')).toBeInTheDocument()
  })

  it('should leave the branch out rather than show an empty one', () => {
    // Blank for a detached checkout, and for every snapshot taken
    // before the branch was recorded.
    header({ summaryOver: { branch: null } })

    expect(screen.queryByText('main')).not.toBeInTheDocument()
    // The rest of the sentence survives it.
    expect(screen.getByText(/a1b2c3d/)).toBeInTheDocument()
  })
})
