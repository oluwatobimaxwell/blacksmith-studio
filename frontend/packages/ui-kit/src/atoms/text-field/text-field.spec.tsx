import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { TextField } from './text-field'

describe('TextField', () => {
  it('should render label, input, and helper text together', () => {
    render(<TextField label="Email" helper="Never shared" />)
    expect(screen.getByText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByText('Never shared')).toBeInTheDocument()
  })

  it('should show error message instead of helper when error is set', () => {
    render(<TextField label="Email" helper="Helper" error="Required" />)
    expect(screen.getByText('Required')).toBeInTheDocument()
    expect(screen.queryByText('Helper')).not.toBeInTheDocument()
  })

  it('should fire onChange when typing', async () => {
    const onChange = vi.fn()
    const { user } = render(<TextField label="Email" onChange={onChange} />)
    await user.type(screen.getByLabelText('Email'), 'a')
    expect(onChange).toHaveBeenCalled()
  })

  it('should forward a ref to the input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextField ref={ref} label="Ref" />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('should match snapshot', () => {
    const { container } = render(<TextField label="L" helper="H" placeholder="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
