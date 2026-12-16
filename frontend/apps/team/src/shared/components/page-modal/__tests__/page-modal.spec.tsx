import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { PageModal } from '../page-modal'

const renderAlone = (element: ReactNode) => renderRoute([{ path: '/', element }])

describe('PageModal', () => {
  it('should show what it is on its own bar, and close from it', async () => {
    const onClose = vi.fn()
    const { user } = renderAlone(
      <PageModal title="Save the sprint goal" onClose={onClose}>
        <div>the task</div>
      </PageModal>,
    )

    expect(await screen.findByText('Save the sprint goal')).toBeInTheDocument()
    expect(screen.getByText('the task')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('should put its heading in the bar in place of the title', async () => {
    renderAlone(
      <PageModal title="S2-005 Save the sprint goal" heading={<span>Sprint 2 › S2-005</span>} onClose={vi.fn()}>
        <div>the task</div>
      </PageModal>,
    )

    expect(await screen.findByText('Sprint 2 › S2-005')).toBeInTheDocument()
    expect(screen.queryByText('S2-005 Save the sprint goal')).not.toBeInTheDocument()
  })
})
