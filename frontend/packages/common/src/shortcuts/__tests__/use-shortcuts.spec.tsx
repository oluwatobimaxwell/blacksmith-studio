import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { useShortcuts, type ShortcutBinding } from '../use-shortcuts'

vi.mock('../is-mac', () => ({ isMac: () => false }))

function Bound({ bindings, isEnabled = true }: { bindings: ShortcutBinding[]; isEnabled?: boolean }) {
  useShortcuts(bindings, isEnabled)
  return <input aria-label="field" />
}

describe('useShortcuts', () => {
  it('should answer a held shortcut anywhere, inside a text field too', () => {
    const onTrigger = vi.fn()
    const { getByLabelText } = render(<Bound bindings={[{ combo: 'mod+p', onTrigger }]} />)

    fireEvent.keyDown(window, { key: 'p', code: 'KeyP', ctrlKey: true })
    fireEvent.keyDown(getByLabelText('field'), { key: 'p', code: 'KeyP', ctrlKey: true })

    expect(onTrigger).toHaveBeenCalledTimes(2)
  })

  it('should keep the key from the browser and from the page, before a field can keep it to itself', () => {
    const onTrigger = vi.fn()
    const onField = vi.fn((event: KeyboardEvent) => event.stopPropagation())
    const { getByLabelText } = render(<Bound bindings={[{ combo: 'mod+p', onTrigger }]} />)
    const field = getByLabelText('field')
    field.addEventListener('keydown', onField)

    const allowed = fireEvent.keyDown(field, { key: 'p', code: 'KeyP', ctrlKey: true })

    expect(onTrigger).toHaveBeenCalledOnce()
    expect(allowed).toBe(false)
    expect(onField).not.toHaveBeenCalled()
  })

  it('should leave a bare key to typing while the caret is in a text field', () => {
    const onTrigger = vi.fn()
    const { getByLabelText } = render(<Bound bindings={[{ combo: '/', onTrigger }]} />)

    fireEvent.keyDown(getByLabelText('field'), { key: '/', code: 'Slash' })
    expect(onTrigger).not.toHaveBeenCalled()

    fireEvent.keyDown(document.body, { key: '/', code: 'Slash' })
    expect(onTrigger).toHaveBeenCalledOnce()
  })

  it('should answer nothing while it is off', () => {
    const onTrigger = vi.fn()
    render(<Bound bindings={[{ combo: 'mod+s', onTrigger }]} isEnabled={false} />)

    fireEvent.keyDown(window, { key: 's', code: 'KeyS', ctrlKey: true })

    expect(onTrigger).not.toHaveBeenCalled()
  })
})
