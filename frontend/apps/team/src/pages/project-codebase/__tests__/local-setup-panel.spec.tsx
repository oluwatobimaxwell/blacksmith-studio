/**
 * How to run this on your own machine.
 *
 * The panel says three things in the order somebody needs them: what
 * the project is written in, what has to be on the machine first, and
 * then the commands. The first two are read off the repository's own
 * config, so the thing worth holding is that it says what this
 * project is rather than what a fullstack project usually is.
 */
import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { render, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { LocalSetupPanel } from '../components/local-setup'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function config(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    type: 'fullstack',
    backend: { port: 8000, framework: 'django' },
    frontend: { port: 5173 },
    ...over,
  })
}

function open(body: string | null = config()) {
  server.use(
    http.get(`${API}/api/projects/:id/codebase/file/`, () =>
      body === null
        ? new HttpResponse(null, { status: 404 })
        : HttpResponse.json({
            path: 'blacksmith.config.json',
            content: body,
            size_bytes: body.length,
            lines: 1,
          }),
    ),
  )
  return render(<LocalSetupPanel isOpen projectId="p-1" repoFullName="octocat/clinic" />)
}

describe('LocalSetupPanel', () => {
  it('should name both halves of what the project is written in', async () => {
    const { container } = open()

    expect(await screen.findByText('Django')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(container.textContent).toContain('REST Framework')
  })

  it('should describe the backend that is actually in the repo', async () => {
    const { container } = open(config({ backend: { framework: 'express' } }))

    expect(await screen.findByText('Express')).toBeInTheDocument()
    expect(container.textContent).toContain('Prisma')
    expect(screen.queryByText('Django')).not.toBeInTheDocument()
  })

  it('should say what has to be on the machine before any of it', async () => {
    open()

    expect(await screen.findByText(/before you start/i)).toBeInTheDocument()
    expect(screen.getByText(/node 20 or newer/i)).toBeInTheDocument()
    expect(screen.getByText(/python 3\.10 or newer/i)).toBeInTheDocument()
  })

  it('should not ask for a runtime the project does not use', async () => {
    // An Express project is Node all the way down. Telling somebody
    // to install Python sends them after a language their repository
    // never mentions.
    open(config({ backend: { framework: 'express' } }))

    expect(await screen.findByText(/node 20 or newer/i)).toBeInTheDocument()
    expect(screen.queryByText(/python/i)).not.toBeInTheDocument()
  })

  it('should hand them the command for the machine they pick', async () => {
    const { container } = open()

    expect(await screen.findByText(/before you start/i)).toBeInTheDocument()

    // Picked rather than assumed. The control opens on whichever
    // machine the reader appears to be on, which is a Linux runner in
    // CI and a laptop on the desk — asserting the opening guess is
    // asserting where the test happens to run.
    await userEvent.click(screen.getByRole('tab', { name: /macos/i }))

    expect(container.textContent).toContain('brew install node')

    await userEvent.click(screen.getByRole('tab', { name: /windows/i }))

    expect(container.textContent).toContain('winget install OpenJS.NodeJS')
    expect(container.textContent).not.toContain('brew install node')
  })

  it('should guess at nothing for a repository we did not scaffold', async () => {
    // No config to read, so there is nothing true to say about what
    // it is written in or what it needs — and `blacksmith setup` on a
    // project that is not one would simply fail.
    open(null)

    expect(await screen.findByText(/not created from a blacksmith starter/i)).toBeInTheDocument()
    expect(screen.queryByText(/before you start/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Django')).not.toBeInTheDocument()
  })
})
