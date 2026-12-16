import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { StepPanel } from '../components/step-panel'
import type { SidePanel as SidePanelState } from '../hooks/use-side-panel'
import { toolStepOf } from '../../conversation/utils/turn-blocks'
import { checklist } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { QaContext } from '../../qa/components/qa/qa-context'
import { ticketBranch } from '../../utils/studio-branch'
import { taskTarget } from '@/api/hooks/chat'

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatRunFile: () => ({ data: null, isLoading: false }),
  useChatDesignReview: () => ({ state: null, isLoading: false }),
  useMoveDesignNote: () => ({ mutate: vi.fn() }),
  useRedrawDesignNote: () => ({ mutate: vi.fn(), isPending: false }),
  useChatFileChange: () => ({ data: undefined, isLoading: false }),
  useChatReviews: () => ({ data: [] }),
  useMarkQaCase: () => ({ mutate: vi.fn(), isPending: false }),
  useDropQaEvidence: () => ({ mutate: vi.fn(), isPending: false }),
  useAddQaCase: () => ({ mutate: vi.fn(), isPending: false }),
}))

const task = {
  id: 't',
  title: 'Log out',
  description: '',
  github_branch: '',
  github_pr_number: null,
} as unknown as Task

function panel(): SidePanelState {
  return { selection: null, open: vi.fn(), showChat: vi.fn(), closeStep: vi.fn() }
}

function show(
  state: SidePanelState,
  selection: NonNullable<SidePanelState['selection']>,
  target = taskTarget(task.id),
) {
  render(
    <QaContext.Provider value={{ ...checklist(), target, latestRunId: 'r1', qaName: 'Farah' }}>
      <StepPanel work={ticketBranch(task)} panel={state} selection={selection} />
    </QaContext.Provider>,
  )
}

describe('StepPanel', () => {
  it('should show a step beside the chat, leaving its close to the tab it opens in', () => {
    const step = toolStepOf('a', { seq: 1, line: 'reading `api/views.py`' })
    show(panel(), { type: 'work', id: 'a:1', steps: [step] })

    expect(screen.getByText('Activities')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  })

  it('should go back to the work a file was opened from', async () => {
    const state = panel()
    const step = toolStepOf('a', { seq: 2, line: 'editing `api/views.py`' })
    const work = { type: 'work' as const, id: 'a:1', steps: [step] }
    show(state, { type: 'edit', id: 'a:2', step, back: work })

    await userEvent.click(screen.getByRole('button', { name: 'Back to all steps' }))

    expect(state.open).toHaveBeenCalledWith(work)
  })
})
