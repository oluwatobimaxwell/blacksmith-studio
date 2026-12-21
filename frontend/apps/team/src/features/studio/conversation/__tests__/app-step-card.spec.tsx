import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { AnsweredAppStep } from '../components/app-step/answered-app-step'
import { buildTimeline } from '../utils/build-timeline'
import type { TurnBlock, TurnItem } from '../utils/timeline-types'
import { run } from '../../__tests__/fixtures'

const { answer, answers, page, apps } = vi.hoisted(() => ({
  answer: { text: '', isWaiting: false },
  answers: {} as Record<string, { text: string; isWaiting: boolean }>,
  page: { open: vi.fn(), openAppCode: vi.fn() },
  apps: { list: [] as object[] },
}))

vi.mock('../hooks/use-tool-answer', () => ({
  useToolAnswer: ({ ref }: { ref: string }) => answers[ref] ?? answer,
}))
vi.mock('../../screen/hooks/use-studio-page', () => ({ useStudioPage: () => page }))
vi.mock('../../apps/hooks/use-shown-apps', () => ({ useShownApps: () => ({ apps: apps.list, isLoading: false }) }))
vi.mock('@/api/hooks/project-sessions', async (actual) => ({
  ...(await actual<object>()),
  useChatCodebases: () => ({
    data: [{ id: 'app-1', key: 'acme.savings', kind: 'app', name: 'Savings', on_chat: true }],
  }),
}))

const chat = {
  projectId: 'p1',
  target: sessionTarget('p1', 's1'),
  branch: 'feat/pay',
  environments: [],
  openPreviews: vi.fn(),
  openGoLive: vi.fn(),
}

function turnOf(records: object[], state: 'running' | 'succeeded' = 'succeeded'): TurnItem {
  const steps = records.map((record, index) => ({
    seq: index + 1,
    kind: 'app' as const,
    ref: `tu-${index + 1}`,
    line: JSON.stringify(record),
  }))
  const [turn] = buildTimeline({
    runs: [run('r1', { state, ended_at: state === 'running' ? null : '2026-12-20T10:00:00Z', steps })],
    messages: [],
    typing: {},
  })
  return turn as TurnItem
}

function card(turn: TurnItem, isLive = false) {
  const block = turn.blocks.find((each) => each.type === 'app') as Extract<TurnBlock, { type: 'app' }>
  render(<AnsweredAppStep chat={chat} turn={turn} block={block} isLive={isLive} selectedId={null} onSelect={vi.fn()} />)
}

const MADE = { tool: 'start_app', id: 'acme.savings', name: 'Savings' }
const EDIT = { tool: 'work', id: 'acme.savings', line: 'editing `ui/app.tsx`' }

describe('AnsweredAppStep', () => {
  it('should show the app made, and open its code in the Code tab', async () => {
    Object.assign(answer, {
      text: JSON.stringify({ app_id: 'app-1', id: 'acme.savings', name: 'Savings' }),
      isWaiting: false,
    })
    card(turnOf([MADE, EDIT]))

    expect(screen.getByText('Savings')).toBeInTheDocument()
    expect(screen.getByText('Made')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show code' }))
    expect(page.openAppCode).toHaveBeenCalledWith('app-1')
  })

  it('should show the step under way while the agent builds it', () => {
    Object.assign(answer, { text: '', isWaiting: false })
    card(turnOf([EDIT], 'running'), true)

    expect(screen.getByText('Building')).toBeInTheDocument()
    expect(screen.getByText(/app\.tsx/)).toBeInTheDocument()
  })

  it('should say why an app was not made, with nothing to open', () => {
    Object.assign(answer, { text: 'An app already has that id. Choose another.\n', isWaiting: false })
    card(turnOf([MADE]))

    expect(screen.getByText('Not made')).toBeInTheDocument()
    expect(screen.getByText('An app already has that id. Choose another.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show code' })).not.toBeInTheDocument()
  })

  it('should say nothing was made when the run ended before the call answered', () => {
    Object.assign(answer, { text: '', isWaiting: false })
    card(turnOf([MADE, EDIT]))

    expect(screen.queryByText('Made')).not.toBeInTheDocument()
    expect(screen.queryByText('Not made')).not.toBeInTheDocument()
  })

  it('should show the app made when a refused call was tried again and made it', () => {
    answers['tu-1'] = { text: 'An app already has that id. Choose another.\n', isWaiting: false }
    answers['tu-2'] = {
      text: JSON.stringify({ app_id: 'app-1', id: 'acme.savings', name: 'Savings' }),
      isWaiting: false,
    }
    card(turnOf([MADE, MADE]))

    expect(screen.getByText('Made')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show code' })).toBeInTheDocument()
    delete answers['tu-1']
    delete answers['tu-2']
  })

  it("should open the chat's dev install of the app in its tab", async () => {
    Object.assign(answer, { text: '', isWaiting: false })
    apps.list = [
      { id: 'i1', app: 'acme.savings.dev-1', outside: { development: { chat: { id: 's1', project: 'p1' } } } },
    ]
    card(turnOf([EDIT]))

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(page.open).toHaveBeenCalledWith('acme.savings.dev-1')
  })
})
