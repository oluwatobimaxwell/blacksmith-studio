import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { TextareaField } from './textarea-field'

describe('TextareaField', () => {
  it('should render label, textarea, and helper text together', () => {
    render(<TextareaField label="Notes" helper="Markdown supported" />)
    expect(screen.getByText('Notes')).toBeInTheDocument()
    expect(screen.getByLabelText('Notes')).toBeInTheDocument()
    expect(screen.getByText('Markdown supported')).toBeInTheDocument()
  })

  it('should show error instead of helper when error is set', () => {
    render(<TextareaField label="Notes" helper="Helper" error="Too long" />)
    expect(screen.getByText('Too long')).toBeInTheDocument()
    expect(screen.queryByText('Helper')).not.toBeInTheDocument()
  })

  it('should fire onChange when typing', async () => {
    const onChange = vi.fn()
    const { user } = render(<TextareaField label="Notes" onChange={onChange} />)
    await user.type(screen.getByLabelText('Notes'), 'a')
    expect(onChange).toHaveBeenCalled()
  })

  it('should forward a ref to the textarea element', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<TextareaField ref={ref} label="Ref" />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
  })

  it('should match snapshot', () => {
    const { container } = render(<TextareaField label="L" helper="H" placeholder="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
