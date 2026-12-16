/**
 * The dock, and why it is not the toolbar.
 *
 * The bar along the top says what you are looking at — repository,
 * branch, commit, when it last synced. The dock says what you can do
 * to it. These cover the second half, which moved out of the bar so
 * neither has to be read to find the other.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { CodebaseDock } from '../components/codebase-dock'

function summary(over: object = {}) {
  return {
    headline: 'Ready',
    detail: '',
    tone: 'success',
    synced: '2h ago',
    commit: 'a1b2c3d',
    branch: 'main',
    canRebuild: true,
    isBuilding: false,
    rebuild: vi.fn(),
    isRebuilding: false,
    ...over,
  } as never
}

function dock(over: { summaryOver?: object; isMapOpen?: boolean; isSetupOpen?: boolean } = {}) {
  const onToggleMap = vi.fn()
  const onOpenSetup = vi.fn()
  render(
    <CodebaseDock
      summary={summary(over.summaryOver)}
      isMapOpen={over.isMapOpen ?? false}
      onToggleMap={onToggleMap}
      isSetupOpen={over.isSetupOpen ?? false}
      onOpenSetup={onOpenSetup}
    />,
  )
  return { onToggleMap, onOpenSetup }
}

describe('the codebase dock', () => {
  it('should offer the map of the repository', async () => {
    const user = userEvent.setup()
    const { onToggleMap } = dock()

    await user.click(screen.getByRole('button', { name: /^map$/i }))

    expect(onToggleMap).toHaveBeenCalledTimes(1)
  })

  it('should offer the way to run it on their own machine', async () => {
    const user = userEvent.setup()
    const { onOpenSetup } = dock()

    await user.click(screen.getByRole('button', { name: /run it locally/i }))

    expect(onOpenSetup).toHaveBeenCalledTimes(1)
  })

  it('should say when a pane it opens is already on screen', () => {
    /** Both open a pane that stays open, so they are toggles and have
     *  to read as toggles rather than as buttons that do nothing the
     *  second time. */
    dock({ isSetupOpen: true, isMapOpen: true })

    expect(screen.getByRole('button', { name: /run it locally/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^map$/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('should offer a refresh only when there is one to make', () => {
    dock({ summaryOver: { canRebuild: false } })

    expect(screen.queryByRole('button', { name: /refresh/i })).not.toBeInTheDocument()
    // The rest of the dock survives that branch.
    expect(screen.getByRole('button', { name: /^map$/i })).toBeInTheDocument()
  })

  it('should stay put while the rebuild it started is running', async () => {
    /** Asking for a rebuild is what turns `canRebuild` false, so a
     *  control that reads only that flag vanishes the instant it is
     *  pressed and returns minutes later. Busy and unavailable is the
     *  honest answer; gone is not. */
    dock({ summaryOver: { canRebuild: false, isBuilding: true } })

    const refresh = screen.getByRole('button', {
      name: /refresh this copy/i,
    })
    expect(refresh).toBeInTheDocument()
    expect(refresh).toBeDisabled()
  })

  it('should pull the latest commits when asked', async () => {
    const user = userEvent.setup()
    const rebuild = vi.fn()
    dock({ summaryOver: { rebuild } })

    await user.click(screen.getByRole('button', { name: /refresh/i }))

    expect(rebuild).toHaveBeenCalledTimes(1)
  })
})
