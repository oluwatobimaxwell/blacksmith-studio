import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { ToolLinesFold } from '../components/tool-lines-fold'

describe('ToolLinesFold', () => {
  it('should say what the folded steps did, and open them from the same line', async () => {
    const onToggle = vi.fn()
    const { rerender } = render(
      <ToolLinesFold label="Read 2 files, ran a command" isOpen={false} onToggle={onToggle} />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Read 2 files, ran a command' }))
    rerender(<ToolLinesFold label="Read 2 files, ran a command" isOpen onToggle={onToggle} />)

    expect(screen.getByRole('button', { name: 'Read 2 files, ran a command' })).toHaveAttribute('aria-expanded', 'true')
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})
