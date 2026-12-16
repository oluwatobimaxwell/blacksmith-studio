import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { DocsActions } from '../docs-actions'

const icon = <span aria-hidden />

describe('DocsActions', () => {
  it('should offer each thing to write, then upload, from one menu', async () => {
    const user = userEvent.setup()
    const onPage = vi.fn()
    render(
      <DocsActions
        onNew={vi.fn()}
        onUpload={vi.fn()}
        writeChoices={[
          { label: 'Write a doc', icon, onClick: vi.fn() },
          { label: 'Make a page', icon, onClick: onPage },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'New' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Write a doc',
      'Make a page',
      'Upload files',
    ])
    await user.click(screen.getByRole('menuitem', { name: 'Make a page' }))

    expect(onPage).toHaveBeenCalledOnce()
  })

  it('should stay one button that writes a doc where nothing else is offered', async () => {
    const user = userEvent.setup()
    const onNew = vi.fn()
    render(<DocsActions onNew={onNew} />)

    await user.click(screen.getByRole('button', { name: 'New' }))

    expect(onNew).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
