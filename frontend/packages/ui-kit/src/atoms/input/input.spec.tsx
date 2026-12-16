import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Input } from './input'

describe('Input', () => {
  it('should render with the given placeholder', () => {
    render(<Input placeholder="you@company.com" />)
    expect(screen.getByPlaceholderText('you@company.com')).toBeInTheDocument()
  })

  it('should fire onChange when the user types', async () => {
    const onChange = vi.fn()
    const { user } = render(<Input onChange={onChange} aria-label="Email" />)
    await user.type(screen.getByLabelText('Email'), 'hi')
    expect(onChange).toHaveBeenCalled()
  })

  it('should not accept input when disabled', async () => {
    const { user } = render(<Input isDisabled aria-label="Locked" />)
    const input = screen.getByLabelText('Locked')
    await user.type(input, 'hi')
    expect(input).toHaveValue('')
  })

  it('should forward a ref to the input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input ref={ref} aria-label="Ref test" />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('should match snapshot', () => {
    const { container } = render(<Input placeholder="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
