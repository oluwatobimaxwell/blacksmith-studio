import { useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StudioComposer } from '../components/studio-composer'
import type { StudioComposer as ComposerState } from '../hooks/use-studio-composer'
import { useSlashActions } from '../hooks/use-slash-actions'
import { useFileMention } from '../hooks/use-file-mention'
import { usePlusMenu } from '../hooks/use-plus-menu'
import { draftActions } from '@/stores'
import { skillActions } from '../utils/skill-actions'
import type { RunControls } from '../../run/hooks/use-run-controls'
import { controls } from '../../__tests__/controls'
import { SKILL_COMMANDS } from '../utils/skill-commands'

const TICKET_WORK = {
  target: { kind: 'task' as const, taskId: 't-1' },
  branch: '',
  hasPr: false,
  prNumber: null,
  base: '',
  apps: [],
  isMade: true,
}

const FOLDERS: Record<string, { name: string; type: 'file' | 'dir'; size_bytes: number }[]> = {
  '': [
    { name: 'src', type: 'dir', size_bytes: 0 },
    { name: 'README.md', type: 'file', size_bytes: 10 },
  ],
  src: [
    { name: 'app.ts', type: 'file', size_bytes: 10 },
    { name: 'api.ts', type: 'file', size_bytes: 10 },
  ],
}
vi.mock('@blacksmith/common/queries/projects', async (original) => ({
  ...(await original<typeof import('@blacksmith/common/queries/projects')>()),
  useCodebaseEntries: (_: unknown, path: string) => ({
    data: { path, entries: FOLDERS[path] ?? [], truncated: false },
    isLoading: false,
    errorMessage: null,
  }),
}))
vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatUsage: () => ({ data: undefined, isLoading: false }),
}))

vi.mock('@/api/hooks/project-docs', async (original) => ({
  ...(await original<typeof import('@/api/hooks/project-docs')>()),
  useProjectDocs: () => ({
    data: {
      count: 2,
      results: [
        { id: 'doc-1', title: 'Checkout flow', format: 'whiteboard' },
        { id: 'doc-2', title: 'Pricing page', format: 'page' },
      ],
    },
    isLoading: false,
  }),
}))

function composer(over: Partial<ComposerState> = {}): ComposerState {
  return {
    placeholder: 'Message Maya',
    isDisabled: false,
    disabledReason: undefined,
    pending: [],
    send: vi.fn(),
    sendTicket: vi.fn(),
    retry: vi.fn(),
    discard: vi.fn(),
    outbox: { retry: vi.fn(), discard: vi.fn() },
    draftId: 'fixture',
    setDraft: vi.fn(),
    plusMenu: { isOpen: false, view: 'root', open: vi.fn(), show: vi.fn(), close: vi.fn() },
    fileMention: { onDraftChange: vi.fn(), close: vi.fn(), pick: vi.fn() },
    onSlashCommand: vi.fn(),
    slashActions: null as never,
    fillCommand: vi.fn(),
    focusSignal: 0,
    references: [],
    addReference: vi.fn(),
    removeReference: vi.fn(),
    sendDraft: vi.fn(),
    sendReference: vi.fn(),
    sendCommand: vi.fn(),
    sendMessage: vi.fn(),
    designNotes: [],
    addDesignNotes: vi.fn(),
    removeDesignNote: vi.fn(),
    hasContext: false,
    codeNotes: [],
    addCodeNotes: vi.fn(),
    removeCodeNote: vi.fn(),
    reviewIssues: { count: 0, code: [], design: [], addAll: null, openReviews: null },
    threats: [],
    addThreat: vi.fn(),
    removeThreat: vi.fn(),
    docs: [],
    addDoc: vi.fn(),
    removeDoc: vi.fn(),
    logs: [],
    appCards: [],
    addAppCard: vi.fn(),
    removeAppCard: vi.fn(),
    logHandoff: null,
    removeLog: vi.fn(),
    acceptsDrop: () => false,
    drop: vi.fn(),
    ticket: null,
    canPickTicket: false,
    isTicketHeld: false,
    pickTicket: vi.fn(),
    removeTicket: vi.fn(),
    openTickets: null,
    ticketChoice: { ask: null, isStarting: false, send: vi.fn(), here: vi.fn(), newChat: vi.fn(), dismiss: vi.fn() },
    ...over,
  }
}

// Each test starts with no draft kept from the one before.
beforeEach(() => draftActions.set('test', ''))

/** Where the page is, to see what opening something puts in it. */
function Address() {
  return <output aria-label="Address">{useLocation().search}</output>
}

/** The quick actions, from the composer's `+` menu. */
async function openQuickActions() {
  await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: /Quick actions/ }))
}

/** The composer with a live draft and its slash, as the hook keeps them. */
function Harness({ base, run = controls() }: { base: ComposerState; run?: RunControls }) {
  const slash = useSlashActions((text) => draftActions.set('test', text), base.sendCommand)
  const plusMenu = usePlusMenu()
  const mention = useFileMention('test', base.addReference, () => {}, plusMenu)
  const state: ComposerState = {
    ...base,
    draftId: 'test',
    setDraft: mention.onDraftChange,
    plusMenu,
    fileMention: mention,
    onSlashCommand: slash.onSlashCommand,
    slashActions: slash.request,
  }
  return (
    <StudioComposer
      projectId="p-1"
      composer={state}
      controls={run}
      teammate={{ name: 'Maya', avatarUrl: null }}
      target={{ kind: 'task', taskId: 't-1' }}
      work={TICKET_WORK}
      quickActions={skillActions(state.send, SKILL_COMMANDS)}
    />
  )
}

describe('StudioComposer', () => {
  it('should send what is written to the teammate', async () => {
    const base = composer()
    render(<Harness base={base} />)

    await userEvent.type(screen.getByPlaceholderText('Message Maya'), 'Add the logout button')
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))

    expect(base.sendDraft).toHaveBeenCalledWith('Add the logout button', [])
  })

  it("should open the codebase's files on a backslash starting a word, walking into a folder to add a file", async () => {
    const base = composer()
    render(<Harness base={base} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.type(box, 'Look at \\')
    expect(box).toHaveValue('Look at ')
    const search = await screen.findByLabelText('Search files, or type a path')
    expect(await screen.findByRole('option', { name: /README\.md/ })).toBeInTheDocument()

    await userEvent.keyboard('{Tab}')
    expect(search).toHaveValue('src/')
    await userEvent.type(search, 'api')
    await userEvent.keyboard('{Enter}')

    expect(base.addReference).toHaveBeenCalledWith({ kind: 'path', path: 'src/api.ts', isFolder: false })
  })

  it("should open the codebase's files beside the + menu when its line is pointed at, and quick actions in their place", async () => {
    render(<Harness base={composer()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))
    await userEvent.hover(await screen.findByRole('menuitem', { name: /Add from the codebase/ }))
    expect(await screen.findByRole('option', { name: /README\.md/ })).toBeInTheDocument()
    await userEvent.hover(screen.getByRole('menuitem', { name: /Quick actions/ }))

    expect(await screen.findByLabelText('Search actions')).toBeInTheDocument()
    expect(screen.queryByLabelText('Search files, or type a path')).toBeNull()
  })

  it('should open the file picker on photos alone when photos are picked from the + menu', async () => {
    const { container } = render(<Harness base={composer()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))
    await userEvent.hover(await screen.findByRole('menuitem', { name: /Add files or photos/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Photos/ }))

    expect(container.querySelector('input[type="file"]')).toHaveAttribute(
      'accept',
      'image/png,image/jpeg,image/gif,image/webp',
    )
  })

  it('should add an artifact found by its title from the + menu', async () => {
    const base = composer()
    render(<Harness base={base} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))
    await userEvent.hover(await screen.findByRole('menuitem', { name: /Add an artifact/ }))
    await userEvent.type(await screen.findByLabelText('Search artifacts'), 'pricing')
    await userEvent.click(screen.getByRole('option', { name: /Pricing page/ }))

    expect(base.addDoc).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'doc-2', title: 'Pricing page', format: 'page' }),
    )
    expect(screen.queryByRole('option', { name: /Checkout flow/ })).toBeNull()
  })

  it('should show how many artifacts the project has beside the line that adds one', async () => {
    render(<Harness base={composer()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))

    expect(await screen.findByRole('menuitem', { name: 'Add an artifact 2' })).toBeInTheDocument()
  })

  it('should say on the + that review notes wait, and offer them in its menu', async () => {
    const reviewIssues = { count: 2, code: [], design: [], addAll: null, openReviews: null }
    render(<Harness base={composer({ reviewIssues })} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message, 2 review notes waiting' }))

    expect(await screen.findByRole('menuitem', { name: /Add review notes/ })).toBeInTheDocument()
  })

  it('should leave tickets and review notes out of the + menu where there are none to add', async () => {
    render(<Harness base={composer()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add to your message' }))
    await screen.findByRole('menuitem', { name: /Quick actions/ })

    expect(screen.queryByRole('menuitem', { name: /Add a ticket/ })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: /Add review notes/ })).toBeNull()
  })

  it('should open one search over the code and the artifacts on an @ starting a word, and add what is picked', async () => {
    const base = composer()
    render(<Harness base={base} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.type(box, 'Ask @')
    expect(box).toHaveValue('Ask ')
    expect(await screen.findByRole('option', { name: /README\.md/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Checkout flow/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Add files or photos/ })).toBeNull()
    await userEvent.type(screen.getByLabelText('Search code, tickets and artifacts'), 'pricing')
    await userEvent.keyboard('{Enter}')

    expect(base.addDoc).toHaveBeenCalledWith(expect.objectContaining({ key: 'doc-2', title: 'Pricing page' }))
  })

  it('should leave an @ inside a word in the box, as in an address', async () => {
    render(<Harness base={composer()} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.type(box, 'me@')

    expect(box).toHaveValue('me@')
    expect(screen.queryByLabelText('Search code, tickets and artifacts')).toBeNull()
  })

  it('should leave a backslash inside a word in the box, as in a path', async () => {
    render(<Harness base={composer()} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.type(box, 'C:\\x')

    expect(box).toHaveValue('C:\\x')
    expect(screen.queryByLabelText('Search files, or type a path')).not.toBeInTheDocument()
  })

  it('should show a threat dropped from the Security center above the box, to take off before sending', async () => {
    const removeThreat = vi.fn()
    const threat = {
      key: 'k-1',
      title: 'tinypool',
      severity: 'Critical',
      color: 'danger',
      where: 'package-lock.json',
      findingIds: ['f-1'],
    }
    render(<Harness base={composer({ threats: [threat], removeThreat, hasContext: true })} />)

    await userEvent.click(screen.getByRole('button', { name: 'Remove threat tinypool' }))

    expect(screen.getByText('tinypool')).toBeInTheDocument()
    expect(removeThreat).toHaveBeenCalledWith('k-1')
  })

  it("should open a threat waiting above the box in the Security center's drawer", async () => {
    const threat = {
      key: 'k-1',
      title: 'tinypool',
      severity: 'Critical',
      color: 'danger',
      where: 'package-lock.json',
      findingIds: ['f-1'],
    }
    render(
      <>
        <Harness base={composer({ threats: [threat], hasContext: true })} />
        <Address />
      </>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open threat tinypool' }))

    expect(screen.getByLabelText('Address')).toHaveTextContent('?threat=k-1')
  })

  it('should stop the reply under way, leaving the session open', async () => {
    const interrupt = vi.fn()
    render(
      <StudioComposer
        projectId="p-1"
        composer={composer()}
        controls={controls({ isLive: true, isReplying: true, interrupt })}
        teammate={{ name: 'Maya', avatarUrl: null }}
        target={{ kind: 'task', taskId: 't-1' }}
        work={TICKET_WORK}
        quickActions={[]}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Stop the reply' }))

    expect(interrupt).toHaveBeenCalled()
  })

  it('should not offer to stop a session that is waiting for a message', () => {
    render(
      <StudioComposer
        projectId="p-1"
        composer={composer()}
        controls={controls({ isLive: true, isReplying: false })}
        teammate={{ name: 'Maya', avatarUrl: null }}
        target={{ kind: 'task', taskId: 't-1' }}
        work={TICKET_WORK}
        quickActions={[]}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Stop the reply' })).not.toBeInTheDocument()
  })

  it('should still take a message while the teammate replies', () => {
    render(
      <StudioComposer
        projectId="p-1"
        composer={composer()}
        controls={controls({ isLive: true, isReplying: true })}
        teammate={{ name: 'Maya', avatarUrl: null }}
        target={{ kind: 'task', taskId: 't-1' }}
        work={TICKET_WORK}
        quickActions={[]}
      />,
    )

    expect(screen.getByPlaceholderText('Message Maya')).not.toBeDisabled()
  })

  it('should say why it is shut to someone who may not chat', () => {
    render(
      <StudioComposer
        projectId="p-1"
        composer={composer({ isDisabled: true, disabledReason: 'Only the ticket’s owner chats with its teammate.' })}
        controls={controls({ isLive: true, isReplying: true })}
        teammate={{ name: 'Maya', avatarUrl: null }}
        target={{ kind: 'task', taskId: 't-1' }}
        work={TICKET_WORK}
        quickActions={[]}
      />,
    )

    expect(screen.getByText('Only the ticket’s owner chats with its teammate.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop the reply' })).not.toBeInTheDocument()
  })
})

describe('StudioComposer skills', () => {
  it('should send a skill as its slash command from the quick actions', async () => {
    const base = composer()
    render(<Harness base={base} />)

    await openQuickActions()
    await userEvent.click(await screen.findByRole('option', { name: /Code review/ }))

    expect(base.send).toHaveBeenCalledWith('/code-review')
  })

  it('should narrow the quick actions to what is searched for, and run the first with Enter', async () => {
    const base = composer()
    render(<Harness base={base} />)

    await openQuickActions()
    await userEvent.type(await screen.findByLabelText('Search actions'), 'security')

    expect(screen.getAllByRole('option')).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    expect(base.send).toHaveBeenCalledWith('/security-review')
  })

  it('should say when no quick action matches', async () => {
    render(<Harness base={composer()} />)

    await openQuickActions()
    await userEvent.type(await screen.findByLabelText('Search actions'), 'zzz')

    expect(screen.getByText('No action matches “zzz”.')).toBeInTheDocument()
  })

  it('should open the quick actions on a slash, searching from there', async () => {
    render(<Harness base={composer()} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.type(box, '/')
    const search = await screen.findByLabelText('Search actions')
    await userEvent.type(search, 'security')

    expect(box).toHaveValue('')
    expect(screen.getAllByRole('option')).toHaveLength(1)
  })

  it('should leave a slash command with its own text as a message', async () => {
    render(<Harness base={composer()} />)
    const box = screen.getByPlaceholderText('Message Maya')

    await userEvent.click(box)
    await userEvent.paste('/code-review the auth part')

    expect(box).toHaveValue('/code-review the auth part')
    expect(screen.queryByLabelText('Search actions')).not.toBeInTheDocument()
  })
})
