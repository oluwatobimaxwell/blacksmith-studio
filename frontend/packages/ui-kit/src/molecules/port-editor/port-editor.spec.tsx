import { describe, expect, it, vi } from 'vitest'
import { FileCode2, Shuffle } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { PortEditor } from './port-editor'

const OPTIONS = [
  { value: 'file' as const, title: 'As the file says', description: 'Its own.', icon: FileCode2 },
  { value: 'auto' as const, title: 'Automatic', description: 'Given.', icon: Shuffle },
]

function renderEditor(props: Partial<Parameters<typeof PortEditor>[0]> = {}) {
  const handlers = { onChange: vi.fn(), onOpen: vi.fn(), onCancel: vi.fn(), onDone: vi.fn() }
  const view = render(
    <PortEditor
      summary="Automatic: given at deploy → 5173"
      title="api: ports"
      options={OPTIONS}
      value="auto"
      isOpen={false}
      {...handlers}
      {...props}
    >
      <span>picked ports</span>
    </PortEditor>,
  )
  return { ...view, ...handlers }
}

describe('PortEditor', () => {
  it('should show its ports in one line and open the dialog to edit them', async () => {
    const { user, onOpen } = renderEditor()

    expect(screen.getByText('Automatic: given at deploy → 5173')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit' }))

    expect(onOpen).toHaveBeenCalled()
  })

  it('should open only the picked choice and pick another by click or arrow key', async () => {
    const { user, onChange, onDone } = renderEditor({ isOpen: true })

    expect(await screen.findByRole('radio', { name: /Automatic/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByText('picked ports')).toHaveLength(1)
    await user.click(screen.getByRole('radio', { name: /As the file says/ }))
    expect(onChange).toHaveBeenLastCalledWith('file')
    screen.getByRole('radio', { name: /Automatic/ }).focus()
    await user.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith('file')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onDone).toHaveBeenCalled()
  })
})
