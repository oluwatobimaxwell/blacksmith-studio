import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SliderField } from './slider-field'

describe('SliderField', () => {
  it('should render label, slider, and helper text together', () => {
    render(<SliderField label="Volume" helper="Range 0-100" defaultValue={50} />)
    expect(screen.getByText('Volume')).toBeInTheDocument()
    expect(screen.getByRole('slider')).toBeInTheDocument()
    expect(screen.getByText('Range 0-100')).toBeInTheDocument()
  })

  it('should show error and hide helper when error is set', () => {
    render(<SliderField label="V" helper="H" error="Out of range" defaultValue={0} />)
    expect(screen.getByText('Out of range')).toBeInTheDocument()
    expect(screen.queryByText('H')).not.toBeInTheDocument()
  })

  it('should reflect defaultValue in aria attributes', () => {
    render(<SliderField label="V" defaultValue={75} />)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '75')
  })

  it('should fire onChange when value moves', async () => {
    const onChange = vi.fn()
    const { user } = render(<SliderField label="V" onChange={onChange} defaultValue={50} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<SliderField label="Snap" helper="H" defaultValue={50} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
