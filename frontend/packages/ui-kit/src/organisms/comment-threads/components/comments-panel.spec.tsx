import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { CommentsPanel } from './comments-panel'
import type { CommentThreadView } from '../types'

const thread = (id: string, body: string, isResolved: boolean): CommentThreadView => ({
  id,
  quote: `About ${id}`,
  isResolved,
  comments: [{ id: `${id}-c`, author: { name: 'Tobi', when: 'Now' }, body }],
  suggestions: [],
})

function renderPanel(filter: 'open' | 'resolved' | 'all', onResolve = vi.fn()) {
  render(
    <CommentsPanel
      howToComment="Select text and press Comment."
      threads={[thread('one', 'Shorter please', false), thread('two', 'Fixed already', true)]}
      filter={filter}
      onFilter={vi.fn()}
      activeId={null}
      onSelect={vi.fn()}
      onResolve={onResolve}
      onReply={vi.fn()}
      onClose={vi.fn()}
    />,
  )
}

describe('CommentsPanel', () => {
  it('should show only open threads under Open', () => {
    renderPanel('open')

    expect(screen.getByText('Shorter please')).toBeInTheDocument()
    expect(screen.queryByText('Fixed already')).not.toBeInTheDocument()
  })

  it('should show resolved threads under Resolved, each reopenable', () => {
    const onResolve = vi.fn()
    renderPanel('resolved', onResolve)

    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }))

    expect(screen.getByText('Fixed already')).toBeInTheDocument()
    expect(onResolve).toHaveBeenCalledWith('two', false)
  })
})
