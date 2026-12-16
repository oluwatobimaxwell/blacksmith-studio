import { ticketBranch } from '../../utils/studio-branch'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render, stubCanvasText, textAcrossElements } from '@blacksmith/test-utils'
import type { Task, TaskPrFile } from '@blacksmith/api'
import { StepFileDiff } from '../components/step-file-diff'
import { toolStepOf } from '../../conversation/utils/turn-blocks'

const kept = { data: undefined as TaskPrFile | null | undefined, isLoading: false, isFetching: false, refetch: vi.fn() }
let live: TaskPrFile | null = null

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatRunFile: () => kept,
}))
vi.mock('@/api/ws-v2', () => ({ useLiveStepFile: () => live }))
vi.mock('../components/file-diff', () => ({ FileDiff: () => <p>from the branch</p> }))

stubCanvasText()

const task = { id: 't1' } as Task
const step = toolStepOf('run-1', { seq: 4, line: 'editing `frontend/src/features/auth/adapter.ts`', ref: 'toolu_1' })
const change: TaskPrFile = {
  path: 'frontend/src/features/auth/adapter.ts',
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1,1 +1,2 @@\n export const a = 1\n+export const fromTheSandbox = 2',
}

describe('StepFileDiff', () => {
  beforeEach(() => {
    kept.data = undefined
    kept.isLoading = false
    kept.isFetching = false
    kept.refetch.mockReset()
    live = null
  })

  it('should show the file as the sandbox had it after the edit', () => {
    live = change

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive={false} />)

    expect(screen.getByText(textAcrossElements('export const fromTheSandbox = 2'))).toBeInTheDocument()
    expect(screen.queryByText('from the branch')).not.toBeInTheDocument()
  })

  it('should show the kept copy once the run has ended', () => {
    kept.data = change

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive={false} />)

    expect(screen.getByText(textAcrossElements('export const fromTheSandbox = 2'))).toBeInTheDocument()
  })

  it('should fall back to the branch for a step that kept no copy', () => {
    kept.data = null

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive={false} />)

    expect(screen.getByText('from the branch')).toBeInTheDocument()
  })

  it('should say when the edit is too large to draw', () => {
    kept.data = { ...change, patch: null }

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive={false} />)

    expect(screen.getByText('Too large to show here')).toBeInTheDocument()
  })

  it('should say a file was created empty', () => {
    kept.data = { ...change, status: 'added', patch: '', additions: 0 }

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive={false} />)

    expect(screen.getByText('An empty file')).toBeInTheDocument()
  })

  it('should read the kept copy again once the edit lands', () => {
    kept.data = null
    live = change

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive />)

    expect(kept.refetch).toHaveBeenCalled()
    expect(screen.getByText(textAcrossElements('export const fromTheSandbox = 2'))).toBeInTheDocument()
  })

  it('should wait for the server while a live run is asked again', () => {
    kept.data = null
    kept.isFetching = true

    render(<StepFileDiff work={ticketBranch(task)} step={step} isRunLive />)

    expect(screen.queryByText('from the branch')).not.toBeInTheDocument()
  })
})
