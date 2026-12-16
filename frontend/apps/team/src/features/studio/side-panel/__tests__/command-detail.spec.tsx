import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { CommandDetail } from '../components/command-detail'
import { toolStepOf } from '../../conversation/utils/turn-blocks'

const kept = { data: undefined as { output: string } | undefined, isLoading: false }
let live: { text: string; whole: boolean } | null = null
const asked = vi.fn()

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatRunOutput: (...args: unknown[]) => {
    asked(...args)
    return kept
  },
}))
vi.mock('@/api/ws-v2', () => ({ useLiveCommandOutput: () => live }))

const TARGET = { kind: 'task', taskId: 't1' } as const
const step = toolStepOf('run-1', { seq: 3, line: 'running `yarn test`', ref: 'toolu_1' })

function show(isRunning: boolean, isRunLive = isRunning) {
  render(<CommandDetail target={TARGET} selection={{ type: 'command', id: step.id, step, isRunning, isRunLive }} />)
}

/** A line of output, whole, however its words were coloured. */
const outputLine = (text: string | RegExp) =>
  screen.getByText((_, element) => {
    const isLine =
      element?.tagName === 'DIV' &&
      element.children.length > 0 &&
      [...element.children].every((child) => child.tagName === 'SPAN')
    if (!isLine) return false
    const content = element!.textContent ?? ''
    return typeof text === 'string' ? content === text : text.test(content)
  })

describe('CommandDetail', () => {
  beforeEach(() => {
    kept.data = undefined
    kept.isLoading = false
    asked.mockReset()
    live = null
  })

  it('should show what a finished command wrote', () => {
    kept.data = { output: 'Tests: 12 passed' }

    show(false)

    expect(screen.getByText('Finished')).toBeInTheDocument()
    expect(screen.getByText('yarn test')).toBeInTheDocument()
    expect(outputLine('Tests: 12 passed')).toBeInTheDocument()
  })

  it('should follow a running command as it writes', () => {
    kept.data = { output: 'collecting' }
    live = { text: 'collecting\nPASS src/a.spec.ts', whole: false }

    show(true)

    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(outputLine(/PASS src\/a\.spec\.ts/)).toBeInTheDocument()
  })

  it('should read all of it again once it finishes while open', () => {
    live = { text: 'the end', whole: true }

    show(true)

    expect(asked).toHaveBeenLastCalledWith(TARGET, 'run-1', 'toolu_1', true)
    expect(screen.getByText('Finished')).toBeInTheDocument()
  })

  it('should keep showing the end it was sent while all of it is read again', () => {
    kept.isLoading = true
    live = { text: 'the end', whole: true }

    show(true)

    expect(screen.getByText('the end')).toBeInTheDocument()
  })

  it('should follow a command still writing after a newer step has started', () => {
    kept.data = { output: '' }
    live = { text: 'still compiling', whole: false }

    show(false, true)

    expect(asked).toHaveBeenLastCalledWith(TARGET, 'run-1', 'toolu_1', false)
    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(screen.getByText('still compiling')).toBeInTheDocument()
  })

  it('should not say nothing was written while the socket sent something', () => {
    kept.data = { output: '' }
    live = { text: 'the end', whole: true }

    show(false, true)

    expect(screen.getByText('the end')).toBeInTheDocument()
    expect(screen.queryByText('(no output)')).not.toBeInTheDocument()
  })

  it('should show all the server kept once it has read it', () => {
    kept.data = { output: 'the start\nthe end' }
    live = { text: 'the end', whole: true }

    show(false, true)

    expect(screen.getByText('the start')).toBeInTheDocument()
  })

  it('should count the lines and show paths from the repository’s root', () => {
    kept.data = { output: '/workspace/.worktrees/job/tree/api/views.py\n/workspace/.worktrees/job/tree/api/urls.py\n' }

    show(false)

    expect(screen.getByText('2 lines')).toBeInTheDocument()
    expect(outputLine(/api\/views\.py/)).toBeInTheDocument()
    expect(screen.queryByText(/workspace/)).not.toBeInTheDocument()
  })

  it('should say when a running command has written nothing yet', () => {
    show(true)

    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(screen.getByText('0 lines')).toBeInTheDocument()
  })
})
