/**
 * The first screen of the first repository most apprentices on a
 * guided build have ever been handed. They did not clone it — we made
 * it while they watched a progress panel — so the thing it has to say
 * is where the editing happens, and in what.
 */
import { describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { render, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { CodebaseWelcome } from '../components/codebase-welcome'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const CONFIG = JSON.stringify({
  type: 'fullstack',
  backend: { port: 8000, framework: 'django' },
  frontend: { port: 5173 },
})

function open(config: string | null = CONFIG) {
  const onOpenSetup = vi.fn()
  const onOpenFile = vi.fn()
  server.use(
    http.get(`${API}/api/projects/:id/codebase/entries/`, () => HttpResponse.json({ entries: [] })),
    // `null` is a repository somebody brought themselves: there is no
    // config in it, and the endpoint refuses rather than invents one.
    http.get(`${API}/api/projects/:id/codebase/file/`, () =>
      config === null
        ? new HttpResponse(null, { status: 404 })
        : HttpResponse.json({
            path: 'blacksmith.config.json',
            content: config,
            size_bytes: config.length,
            lines: 1,
          }),
    ),
  )
  const result = render(
    <CodebaseWelcome projectId="p-1" repoFullName="octocat/clinic" onOpenFile={onOpenFile} onOpenSetup={onOpenSetup} />,
  )
  return { ...result, onOpenSetup, onOpenFile }
}

describe('CodebaseWelcome', () => {
  it('should name what the project is written in', async () => {
    // They chose a shape and a backend in a dropdown weeks ago and
    // have not seen either word since. The tree shows them `apps/`
    // and leaves them to work out what that makes their project.
    open()

    expect(await screen.findByText('Django')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
  })

  it('should guess at nothing for a repository we did not scaffold', async () => {
    open(null)

    expect(await screen.findByText(/editing happens on your machine/i)).toBeInTheDocument()
    expect(screen.queryByText('Django')).not.toBeInTheDocument()
    expect(screen.queryByText('React')).not.toBeInTheDocument()
  })

  it('should say where the editing happens', async () => {
    open()

    expect(await screen.findByText(/editing happens on your machine/i)).toBeInTheDocument()
    expect(screen.getByText(/open the folder in a code editor/i)).toBeInTheDocument()
  })

  it('should suggest editors to open it in', async () => {
    /** "Open it in your editor" assumes an editor, and somebody on
     *  their first repository may not have one yet. */
    open()

    for (const name of ['VS Code', 'Cursor', 'JetBrains', 'Zed']) {
      expect(await screen.findByRole('link', { name })).toBeInTheDocument()
    }
  })

  it('should point each suggestion at where to get it', async () => {
    open()

    const vscode = await screen.findByRole('link', { name: 'VS Code' })

    expect(vscode).toHaveAttribute('href', 'https://code.visualstudio.com')
    expect(vscode).toHaveAttribute('target', '_blank')
  })

  it('should still offer the walkthrough for running it', async () => {
    const { user, onOpenSetup } = open()

    await user.click(await screen.findByRole('button', { name: /run it locally/i }))

    expect(onOpenSetup).toHaveBeenCalled()
  })
})
