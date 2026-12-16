import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AgentWorkingFrame } from './agent-working-frame'

describe('AgentWorkingFrame', () => {
  it('should say the agent is at work, and ask before stopping it', async () => {
    const onStop = vi.fn()
    render(<AgentWorkingFrame name="Agent" onStop={onStop} confirmStopOn="page" />)

    expect(screen.getByRole('status')).toHaveTextContent('Following Agent')
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(onStop).not.toHaveBeenCalled()
    await screen.findByText('It stops working on this page. What it has made so far stays.')
    await userEvent.click(screen.getAllByRole('button', { name: 'Stop' }).at(-1)!)

    await waitFor(() => expect(onStop).toHaveBeenCalledOnce())
  })

  it('should stop at once where nothing needs asking', async () => {
    const onStop = vi.fn()
    render(<AgentWorkingFrame name="Agent" onStop={onStop} />)

    await userEvent.click(screen.getByRole('button', { name: 'Stop' }))

    expect(onStop).toHaveBeenCalledOnce()
  })

  it('should say the agent waits to start while no machine is free for it', () => {
    render(<AgentWorkingFrame name="Agent" isWaiting onStop={vi.fn()} />)

    expect(screen.getByRole('status')).toHaveTextContent('Waiting to start')
  })
})
