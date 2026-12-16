import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Sprint } from '@blacksmith/api'
import { SprintDialogs } from '../sprint-dialogs'
import type { SprintArchivePrompt, SprintCompletionPrompt, SprintDeletePrompt, SprintStartPrompt } from '../../hooks'

const SPRINT = { id: 's1', name: 'Sprint 03' } as unknown as Sprint

function closedPrompt() {
  return {
    isOpen: false,
    isSubmitting: false,
    open: vi.fn(),
    onConfirm: vi.fn(),
    onClose: vi.fn(),
  }
}

function renderDialogs(completion: Partial<SprintCompletionPrompt> = {}) {
  const onConfirm = vi.fn()
  const result = render(
    <SprintDialogs
      sprint={SPRINT}
      start={{ ...closedPrompt(), canStart: false } as SprintStartPrompt}
      completion={
        {
          ...closedPrompt(),
          canComplete: true,
          onConfirm,
          ...completion,
        } as SprintCompletionPrompt
      }
      archive={closedPrompt() as SprintArchivePrompt}
      remove={{ ...closedPrompt(), canDelete: false } as SprintDeletePrompt}
    />,
  )
  return { ...result, onConfirm }
}

describe('SprintDialogs · completing a sprint', () => {
  it('should stay shut until the reader asks to complete', () => {
    /* It used to open itself the moment the last task landed. The
     * banner above the board says that now; this dialog answers a
     * click and nothing else. */
    renderDialogs()

    expect(screen.queryByText('Complete Sprint 03?')).toBeNull()
  })

  it('should ask before the sprint is closed', () => {
    renderDialogs({ isOpen: true })

    expect(screen.getByText('Complete Sprint 03?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Complete sprint' })).toBeInTheDocument()
  })

  it('should call the backend only once the reader confirms', async () => {
    const { user, onConfirm } = renderDialogs({ isOpen: true })

    expect(onConfirm).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Complete sprint' }))

    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('should let the reader back out', async () => {
    const onClose = vi.fn()
    const { user, onConfirm } = renderDialogs({ isOpen: true, onClose })

    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
