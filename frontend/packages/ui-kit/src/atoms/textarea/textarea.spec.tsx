import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Textarea } from './textarea'

describe('Textarea', () => {
  it('should render with the given placeholder', () => {
    render(<Textarea placeholder="Notes" />)
    expect(screen.getByPlaceholderText('Notes')).toBeInTheDocument()
  })

  it('should fire onChange when the user types', async () => {
    const onChange = vi.fn()
    const { user } = render(<Textarea onChange={onChange} aria-label="Notes" />)
    await user.type(screen.getByLabelText('Notes'), 'hi')
    expect(onChange).toHaveBeenCalled()
  })

  it('should not accept input when disabled', async () => {
    const { user } = render(<Textarea isDisabled aria-label="Locked" />)
    const ta = screen.getByLabelText('Locked')
    await user.type(ta, 'hi')
    expect(ta).toHaveValue('')
  })

  it('should forward a ref to the textarea element', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<Textarea ref={ref} aria-label="Ref" />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
  })

  it('should match snapshot', () => {
    const { container } = render(<Textarea placeholder="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
