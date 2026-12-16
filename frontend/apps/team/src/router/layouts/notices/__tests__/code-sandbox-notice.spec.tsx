import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { PROJECT_ID, buildCodebaseAccess } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { ProjectNotices } from '../components/project-notices'
import { useCodeSandboxNotice } from '../hooks'

/** The Code Sandbox notice alone, as the bar's middle shows it. */
function CodeSandbox() {
  const codeSandbox = useCodeSandboxNotice(PROJECT_ID)
  return <ProjectNotices notices={{ github: null, codeSandbox, working: null, hasAny: Boolean(codeSandbox) }} />
}

function renderNotice() {
  return render(<CodeSandbox />)
}

describe('CodeSandboxNotice', () => {
  it('should show no chip while the codebase-access query is loading', () => {
    renderNotice()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should show no chip when the checkout is ready', async () => {
    patchMockState({ codebaseAccess: buildCodebaseAccess({ snapshot_state: 'ready' }) })
    renderNotice()
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should offer a rebuild when the checkout is missing', async () => {
    patchMockState({ codebaseAccess: buildCodebaseAccess({ snapshot_state: 'missing', is_ready: false }) })
    renderNotice()

    expect(await screen.findByText('Rebuild the Code Sandbox')).toBeInTheDocument()
    expect(await screen.findByText(/nobody can read your code/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^rebuild$/i })).toBeInTheDocument()
  })

  it('should offer a retry when the build failed', async () => {
    patchMockState({ codebaseAccess: buildCodebaseAccess({ snapshot_state: 'failed', is_ready: false }) })
    renderNotice()

    expect(await screen.findByRole('button', { name: /^retry$/i })).toBeInTheDocument()
  })

  it('should say the failure reason when the build recorded one', async () => {
    patchMockState({
      codebaseAccess: buildCodebaseAccess({
        snapshot_state: 'failed',
        is_ready: false,
        failure_reason: 'We could not reach octo/repo on GitHub.',
      }),
    })
    renderNotice()

    expect(await screen.findByText(/we could not reach octo\/repo on github/i)).toBeInTheDocument()
  })

  it('should offer a cancel and no rebuild while a rebuild runs', async () => {
    patchMockState({ codebaseAccess: buildCodebaseAccess({ snapshot_state: 'pending', is_ready: false }) })
    renderNotice()

    expect(await screen.findByRole('button', { name: /^cancel$/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(rebuild|retry)$/i })).not.toBeInTheDocument()
  })

  it('should turn into a rebuild in progress after rebuilding', async () => {
    patchMockState({ codebaseAccess: buildCodebaseAccess({ snapshot_state: 'missing', is_ready: false }) })
    const { user } = renderNotice()

    await user.click(await screen.findByRole('button', { name: /^rebuild$/i }))

    await waitFor(() => expect(screen.getByText('Rebuilding Code Sandbox')).toBeInTheDocument())
  })
})
