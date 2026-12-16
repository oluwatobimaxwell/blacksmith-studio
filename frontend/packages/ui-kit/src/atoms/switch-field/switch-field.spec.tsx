import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SwitchField } from './switch-field'

describe('SwitchField', () => {
  it('should render label and switch together', () => {
    render(<SwitchField id="notif" label="Email notifications" />)
    expect(screen.getByText('Email notifications')).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
  })

  it('should show helper text when no error is set', () => {
    render(<SwitchField id="x" label="X" helper="Helper text" />)
    expect(screen.getByText('Helper text')).toBeInTheDocument()
  })

  it('should show error and hide helper when error is set', () => {
    render(<SwitchField id="x" label="X" helper="H" error="E" />)
    expect(screen.getByText('E')).toBeInTheDocument()
    expect(screen.queryByText('H')).not.toBeInTheDocument()
  })

  it('should fire onChange when switch is toggled', async () => {
    const onChange = vi.fn()
    const { user } = render(<SwitchField id="x" label="X" onChange={onChange} />)
    await user.click(screen.getByRole('checkbox'))
    expect(onChange).toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<SwitchField id="snap" label="Snap" helper="H" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
