/**
 * Opening a file, and getting back out of one.
 *
 * The viewer fills the page, so without a way to close it the only
 * route back to the starting screen was the browser's back button
 * into a URL the page rewrites with `replace`. That is to say: there
 * wasn't one.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { CodebaseFile } from '../components/codebase-file'

const useCodebaseFile = vi.hoisted(() => vi.fn())
const useCodebaseEntries = vi.hoisted(() => vi.fn())
vi.mock('@/api/hooks/projects', () => ({ useCodebaseFile, useCodebaseEntries }))
vi.mock('@blacksmith/common/queries/projects', () => ({ useCodebaseFile, useCodebaseEntries }))

function serve(over: Record<string, unknown> = {}) {
  useCodebaseFile.mockReturnValue({
    data: { path: 'src/app.py', content: 'print("hi")\n', lines: 2, size_bytes: 12 },
    isLoading: false,
    errorMessage: null,
    ...over,
  })
  useCodebaseEntries.mockReturnValue({
    data: {
      path: '',
      entries: [
        { name: 'backend', type: 'dir', size_bytes: 0 },
        { name: 'README.md', type: 'file', size_bytes: 2193 },
      ],
      truncated: false,
    },
    isLoading: false,
    errorMessage: null,
  })
}

function view(over: { path?: string | null } = {}) {
  const onClose = vi.fn()
  const onOpenFile = vi.fn()
  const onOpenSetup = vi.fn()
  render(
    <CodebaseFile
      projectId="p-1"
      path={over.path === undefined ? 'src/app.py' : over.path}
      repoFullName="acme/clinic"
      onOpenFile={onOpenFile}
      onClose={onClose}
      onOpenSetup={onOpenSetup}
    />,
  )
  return { onClose, onOpenFile, onOpenSetup }
}

describe('CodebaseFile', () => {
  it('should offer a way out of the file it is showing', async () => {
    serve()
    const user = userEvent.setup()
    const { onClose } = view()

    await user.click(screen.getByRole('button', { name: 'Close file' }))

    expect(onClose).toHaveBeenCalled()
  })

  it('should keep the frame around a file that would not open', async () => {
    // The refusals are the states somebody is most likely to be stuck
    // in, so this is where the header saying which file it is, and
    // Close sitting where Close always sits, matter most. Dropping
    // the frame left a sentence alone on an empty canvas.
    serve({ data: null, errorMessage: 'This file is too big to show here.' })
    const user = userEvent.setup()
    const { onClose } = view()

    expect(screen.getByText('src/app.py')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close file' }))

    expect(onClose).toHaveBeenCalled()
  })

  it('should say what happened and offer the way out of it', async () => {
    serve({
      data: null,
      errorMessage: 'This file has too many lines to show here.',
      apiError: { code: 'too_long' },
    })
    view()

    // Not "Nothing to show": the file is there, it just will not
    // render here, and GitHub is a control rather than a phrase
    // buried in the sentence.
    expect(screen.getByText('Too big to open here')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open on github/i })).toHaveAttribute(
      'href',
      'https://github.com/acme/clinic/blob/HEAD/src/app.py',
    )
  })

  it('should suggest real files from the repository when nothing is open', async () => {
    serve()
    const user = userEvent.setup()
    const { onOpenFile } = view({ path: null })

    await user.click(screen.getByText('README.md'))

    expect(onOpenFile).toHaveBeenCalledWith('README.md')
    // The folder in the same listing is not offered: it cannot be
    // opened in a viewer.
    expect(screen.queryByText('backend')).not.toBeInTheDocument()
  })

  it('should send somebody to the setup panel from the starting screen', async () => {
    serve()
    const user = userEvent.setup()
    const { onOpenSetup } = view({ path: null })

    await user.click(screen.getByRole('button', { name: /Run it locally/ }))

    expect(onOpenSetup).toHaveBeenCalled()
  })

  it('should open a README as it reads, not as it is written', async () => {
    // The starting screen sends people here first, and a README is
    // written to be read.
    serve({
      data: {
        path: 'README.md',
        content: '# Clinic booking\n\nReplaces the paper diary.\n',
        lines: 3,
        size_bytes: 44,
      },
    })
    view({ path: 'README.md' })

    expect(await screen.findByRole('heading', { name: 'Clinic booking' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true')
  })

  it('should hand back the source when asked for it', async () => {
    serve({
      data: {
        path: 'README.md',
        content: '# Clinic booking\n',
        lines: 2,
        size_bytes: 18,
      },
    })
    const user = userEvent.setup()
    view({ path: 'README.md' })

    await user.click(screen.getByRole('tab', { name: 'Code' }))

    // The hash is the source showing, and it is not in the rendered
    // form of the same line.
    expect(screen.getByText('#')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Clinic booking' })).not.toBeInTheDocument()
  })

  it('should not offer a switch for a file whose source is the only form', () => {
    serve()
    view()

    expect(screen.queryByRole('tab', { name: 'Preview' })).not.toBeInTheDocument()
  })
})
