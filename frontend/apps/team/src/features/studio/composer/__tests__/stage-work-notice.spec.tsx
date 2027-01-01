import { useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StageWorkNotice } from '../components/stage-work-notice'
import { STAGE_MESSAGES } from '../utils/stage-messages'
import type { StageAtWork } from '../../conversation/utils/stage-at-work'

const stage = (over: Partial<StageAtWork> = {}): StageAtWork => ({
  item: {
    type: 'sub-agent',
    id: 'sub-agent:m1',
    flow: { stage: 'test', agent: 'farah', role: 'tester', asked: "Run the ticket's test cases." },
    brief: 'Run them.',
    at: '2027-01-01T07:14:00Z',
    runId: 'r1',
    turns: [],
  },
  moveId: 'm1',
  taskId: 't1',
  taskCode: 'BACKLOG-010',
  state: 'working',
  summary: 'Read 18 files, ran 65 commands',
  now: 'Running npx vitest run',
  todo: null,
  isQueued: false,
  ...over,
})

describe('StageWorkNotice', () => {
  it('should open the ticket over the page from its code', async () => {
    render(
      <>
        <StageWorkNotice stage={stage()} send={vi.fn()} onContinue={vi.fn()} onSelect={vi.fn()} />
        <Address />
      </>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open BACKLOG-010' }))

    expect(screen.getByLabelText('Address').textContent).toContain('ticket=t1')
  })

  it('should show only the code while the ticket is not known', () => {
    render(<StageWorkNotice stage={stage({ taskId: '' })} send={vi.fn()} onContinue={vi.fn()} onSelect={vi.fn()} />)

    expect(screen.getByText('BACKLOG-010')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open BACKLOG-010' })).toBeNull()
  })

  it('should show who works which stage and what it has done, and ask it to pause or move on', async () => {
    const send = vi.fn()
    render(<StageWorkNotice stage={stage()} send={send} onContinue={vi.fn()} onSelect={vi.fn()} />)

    expect(screen.getByText('Tester · Test')).toBeInTheDocument()
    expect(screen.getByText('BACKLOG-010')).toBeInTheDocument()
    expect(screen.getByText('Read 18 files, ran 65 commands')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Pause/ }))
    await userEvent.click(screen.getByRole('button', { name: /Move to Deploy/ }))

    expect(send).toHaveBeenNthCalledWith(1, STAGE_MESSAGES.pause)
    expect(send).toHaveBeenNthCalledWith(2, STAGE_MESSAGES.next('deploy'))
  })

  it('should offer to carry on once the agent waits for the person', async () => {
    const send = vi.fn()
    render(<StageWorkNotice stage={stage({ state: 'waiting' })} send={send} onContinue={vi.fn()} onSelect={vi.fn()} />)

    expect(screen.getByText(/waiting for you/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Resume/ }))

    expect(send).toHaveBeenCalledWith(STAGE_MESSAGES.resume)
  })

  it('should pick a stopped part up again where it stopped, saying why it stopped', async () => {
    const onContinue = vi.fn()
    const stopped = stage({ state: 'stopped', now: 'The tester stopped before every test case was run.' })
    render(<StageWorkNotice stage={stopped} send={vi.fn()} onContinue={onContinue} onSelect={vi.fn()} />)

    expect(screen.getByText(/stopped$/)).toBeInTheDocument()
    expect(screen.getByText('The tester stopped before every test case was run.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Move to/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Continue/ }))

    expect(onContinue).toHaveBeenCalled()
  })

  it('should open the stage agent transcript', async () => {
    const onSelect = vi.fn()
    render(<StageWorkNotice stage={stage()} send={null} onContinue={vi.fn()} onSelect={onSelect} />)

    expect(screen.queryByRole('button', { name: /Pause/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Transcript' }))

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ type: 'sub-agent', id: 'sub-agent:m1' }))
  })

  it('should show nothing with no stage agent at work', () => {
    render(<StageWorkNotice stage={null} send={vi.fn()} onContinue={vi.fn()} onSelect={vi.fn()} />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

function Address() {
  return <output aria-label="Address">{useLocation().search}</output>
}
