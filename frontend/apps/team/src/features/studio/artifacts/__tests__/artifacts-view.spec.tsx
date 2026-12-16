import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { ProjectDocument } from '@blacksmith/api'
import { docsMessage, useActiveDoc, useProjectDocsPage } from '@blacksmith/common/docs-screen'
import { useCreateProjectDoc, useProjectDocs, useUpdateProjectDoc } from '@blacksmith/common/queries/project-docs'
import { sessionTarget, useChatMessages } from '@/api/hooks/chat'
import { useAskInArtifact } from '@/api/hooks/project-sessions'
import { ArtifactsView } from '../components/artifacts-view'

vi.mock('@blacksmith/common/docs-screen', async (actual) => ({
  ...(await actual<object>()),
  useProjectDocsPage: vi.fn(),
  useActiveDoc: vi.fn(),
}))
vi.mock('@blacksmith/common/queries/project-docs', async (actual) => ({
  ...(await actual<object>()),
  useUpdateProjectDoc: vi.fn(),
  useCreateProjectDoc: vi.fn(),
  useProjectDocs: vi.fn(),
}))
vi.mock('@/api/hooks/chat', async (actual) => ({ ...(await actual<object>()), useChatMessages: vi.fn() }))
const askInArtifact = vi.fn()
vi.mock('@/api/hooks/project-sessions', async (actual) => ({ ...(await actual<object>()), useAskInArtifact: vi.fn() }))

const PLAN = {
  id: 'd-1',
  project: 'p-1',
  format: 'doc',
  editor: 'doc',
  kind: 'project_plan',
  title: 'Project plan',
  summary: '',
  body: '## Phases',
  file_url: '',
  sprint: null,
  is_upcoming: false,
  is_read: true,
  updated_at: '2026-12-01T00:00:00Z',
} as unknown as ProjectDocument
const NOTE = { ...PLAN, id: 'd-2', kind: 'other', title: 'Booking notes', is_read: false } as ProjectDocument

const updating = { mutate: vi.fn(), isPending: false, error: null }

function given(said: string[] = [], written: ProjectDocument[] = []) {
  vi.mocked(useProjectDocs).mockReturnValue({ data: { results: written } } as never)
  vi.mocked(useProjectDocsPage).mockImplementation((({ onlyUnread }: { onlyUnread?: boolean }) => ({
    docs: onlyUnread ? [NOTE] : [PLAN, NOTE],
    upcoming: [],
    unreadCount: 1,
    description: '',
    isLoading: false,
    isEmpty: false,
    errorMessage: null,
  })) as never)
  vi.mocked(useActiveDoc).mockImplementation((({ docId }: { docId?: string }) => ({
    doc: [PLAN, NOTE].find((doc) => doc.id === docId),
    isLoading: false,
    errorMessage: null,
  })) as never)
  vi.mocked(useUpdateProjectDoc).mockReturnValue(updating as never)
  vi.mocked(useAskInArtifact).mockReturnValue({ ask: askInArtifact })
  vi.mocked(useCreateProjectDoc).mockReturnValue({ mutate: vi.fn(), isPending: false, error: null } as never)
  vi.mocked(useChatMessages).mockReturnValue({
    messages: said.map((body, index) => ({ id: `m${index}`, body })),
    isLoading: false,
  } as never)
}

const view = (sessionId: string) => render(<ArtifactsView projectId="p-1" target={sessionTarget('p-1', sessionId)} />)
const panel = () => within(screen.getByRole('navigation', { name: 'Artifacts' }))

describe('ArtifactsView', () => {
  beforeEach(() => given())

  it('should list the artifacts by group, and ask for one to be opened or a new one added', () => {
    view('a1')

    expect(panel().getByText('Docs')).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'Project plan' })).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'All artifacts' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Open an artifact')).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'New' })).toBeInTheDocument()
  })

  it('should make a new doc at once from New, to write in place', async () => {
    const creating = { mutate: vi.fn(), isPending: false, error: null }
    vi.mocked(useCreateProjectDoc).mockReturnValue(creating as never)
    view('a1')

    await userEvent.click(panel().getByRole('button', { name: 'New' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'New doc',
      'New page',
      'New whiteboard',
      'Upload files',
    ])
    await userEvent.click(screen.getByRole('menuitem', { name: 'New page' }))

    expect(creating.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'p-1', format: 'page', title: 'Untitled' }),
      expect.anything(),
    )
  })

  it('should open an artifact beside the list, ask the agent for a change from inside it, off the chat, and close it', async () => {
    view('a2')

    await userEvent.click(panel().getByRole('button', { name: 'Project plan' }))
    expect(screen.getByRole('textbox', { name: 'Artifact title' })).toHaveValue('Project plan')
    await userEvent.click(screen.getByRole('button', { name: 'Ask agent' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Describe a change' }), 'Add a risks section{Enter}')

    expect(askInArtifact).toHaveBeenCalledWith('d-1', 'Add a risks section', expect.anything())
    expect(screen.queryByRole('textbox', { name: 'Describe a change' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Close the artifact' }))
    expect(screen.getByText('Open an artifact')).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'Project plan' })).not.toHaveAttribute('aria-current')
  })

  it('should save a change written in place on its own, a moment after the last key', async () => {
    view('a5')
    await userEvent.click(panel().getByRole('button', { name: 'Project plan' }))

    const title = screen.getByRole('textbox', { name: 'Artifact title' })
    await userEvent.clear(title)
    await userEvent.type(title, 'Delivery plan')

    await waitFor(
      () =>
        expect(updating.mutate).toHaveBeenCalledWith(
          expect.objectContaining({ docId: 'd-1', title: 'Delivery plan' }),
          expect.anything(),
        ),
      { timeout: 3000 },
    )
  })

  it('should narrow to the unread ones', async () => {
    view('a3')

    await userEvent.click(panel().getByRole('button', { name: 'Unread' }))

    expect(panel().queryByRole('button', { name: 'Project plan' })).not.toBeInTheDocument()
    expect(panel().getByRole('button', { name: /Booking notes/ })).toBeInTheDocument()
  })

  it('should list the artifacts handed to this chat, opening them in place', async () => {
    given([docsMessage([{ key: 'd-1', title: 'Project plan', to: '/w-1/projects/p-1/docs/d-1' }], 'Read this')])
    view('a4')

    await userEvent.click(panel().getByRole('button', { name: 'This chat' }))

    expect(panel().getByText('Handed to this chat')).toBeInTheDocument()
    expect(
      within(panel().getByRole('group', { name: 'Handed to this chat' })).getByRole('button', { name: 'Project plan' }),
    ).toBeInTheDocument()
  })

  it("should list what this chat's teammate wrote apart, and each artifact once", async () => {
    given(
      [
        docsMessage(
          [
            { key: 'd-2', title: 'Booking notes', to: '/p-1/docs/d-2' },
            { key: 'd-1', title: 'Project plan', to: '/w-1/projects/p-1/docs/d-1' },
          ],
          'Read these',
        ),
      ],
      [NOTE],
    )
    view('a6')

    await userEvent.click(panel().getByRole('button', { name: /This chat/ }))
    const written = within(panel().getByRole('group', { name: 'Written in this chat' }))
    const handed = within(panel().getByRole('group', { name: 'Handed to this chat' }))

    expect(written.getByRole('button', { name: /Booking notes/ })).toBeInTheDocument()
    expect(handed.queryByRole('button', { name: /Booking notes/ })).not.toBeInTheDocument()
    expect(handed.getByRole('button', { name: 'Project plan' })).toBeInTheDocument()
    expect(vi.mocked(useProjectDocs)).toHaveBeenCalledWith('p-1', 'a6')
  })
})
