import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { RebuildSandbox } from '../components/machines/rebuild-sandbox'
import { useRebuildChatSandbox } from '@/api/hooks/chat'

vi.mock('@/api/hooks/chat', () => ({ useRebuildChatSandbox: vi.fn() }))

describe('RebuildSandbox', () => {
  it("should ask first, then rebuild the ticket's sandbox and close the machine's details", async () => {
    const mutate = vi.fn((_vars, cbs) => cbs.onSuccess({ outcome: 'ending' }))
    vi.mocked(useRebuildChatSandbox).mockReturnValue({ mutate, isPending: false } as never)
    const onDone = vi.fn()
    render(<RebuildSandbox target={{ kind: 'task', taskId: 't-1' }} onDone={onDone} />)

    await userEvent.click(screen.getByRole('button', { name: 'Rebuild computer' }))
    expect(mutate).not.toHaveBeenCalled()
    await userEvent.click(await screen.findByRole('button', { name: 'Rebuild' }))

    expect(mutate).toHaveBeenCalledWith(undefined, expect.anything())
    expect(onDone).toHaveBeenCalled()
    expect(await screen.findByText('Rebuilding the agent computer')).toBeInTheDocument()
  })
})
