import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { WorkDetail } from '../components/work-detail'
import { toolStepOf } from '../../conversation/utils/turn-blocks'

const steps = [
  toolStepOf('a', { seq: 1, line: 'reading `api/models.py`' }),
  toolStepOf('a', { seq: 2, line: 'editing `api/views.py`' }),
]

describe('WorkDetail', () => {
  it('should list every step, a change naming its file', () => {
    render(<WorkDetail selection={{ type: 'work', id: 'a:1', steps }} onOpen={vi.fn()} />)

    expect(screen.queryByText('Files changed')).not.toBeInTheDocument()
    expect(screen.getByText('Activities')).toBeInTheDocument()
    expect(screen.getByText('api/models.py')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Editing views\.py/ })).toBeInTheDocument()
  })

  it('should not offer to open a step that changed no file it names', () => {
    const odd = [toolStepOf('a', { seq: 1, line: 'editing `False`' })]
    render(<WorkDetail selection={{ type: 'work', id: 'a:1', steps: odd }} onOpen={vi.fn()} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should open a changed file, with the way back to the work', async () => {
    const onOpen = vi.fn()
    const selection = { type: 'work' as const, id: 'a:1', steps }
    render(<WorkDetail selection={selection} onOpen={onOpen} />)

    await userEvent.click(screen.getByRole('button', { name: /views\.py/ }))

    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ type: 'edit', id: 'a:2', back: selection }))
  })

  it('should say the work is running, newest step first', () => {
    render(<WorkDetail selection={{ type: 'work', id: 'a:1', steps, isLive: true }} onOpen={vi.fn()} />)

    expect(screen.getByText('Running')).toBeInTheDocument()
    const rows = screen.getAllByText(/^(Reading|Editing)$/).map((node) => node.textContent)
    expect(rows).toEqual(['Editing', 'Reading'])
  })

  it('should count the steps of work that has stopped', () => {
    render(<WorkDetail selection={{ type: 'work', id: 'a:1', steps }} onOpen={vi.fn()} />)

    expect(screen.getByText('2 steps')).toBeInTheDocument()
    expect(screen.queryByText('Running')).not.toBeInTheDocument()
  })

  it('should open a command to what it wrote, with the way back to the work', async () => {
    const onOpen = vi.fn()
    const commands = [toolStepOf('a', { seq: 1, line: 'running `yarn test`', ref: 'toolu_1' })]
    const selection = { type: 'work' as const, id: 'a:1', steps: commands }
    render(<WorkDetail selection={selection} onOpen={onOpen} />)

    await userEvent.click(screen.getByRole('button', { name: /yarn test/ }))

    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ type: 'command', id: 'a:1', back: selection }))
  })

  it('should not offer to open a command kept before its output was', () => {
    const old = [toolStepOf('a', { seq: 1, line: 'running `yarn test`' })]
    render(<WorkDetail selection={{ type: 'work', id: 'a:1', steps: old }} onOpen={vi.fn()} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
