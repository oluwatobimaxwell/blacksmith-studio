import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CheckboxField } from './checkbox-field'

describe('CheckboxField', () => {
  it('should render label and helper text together', () => {
    render(<CheckboxField label="Subscribe" helper="Daily digest" />)
    expect(screen.getByLabelText('Subscribe')).toBeInTheDocument()
    expect(screen.getByText('Daily digest')).toBeInTheDocument()
  })

  it('should show error and hide helper when error is set', () => {
    render(<CheckboxField label="Subscribe" helper="H" error="You must confirm" />)
    expect(screen.getByText('You must confirm')).toBeInTheDocument()
    expect(screen.queryByText('H')).not.toBeInTheDocument()
  })

  it('should fire onChange when toggled', async () => {
    const onChange = vi.fn()
    const { user } = render(<CheckboxField label="X" onChange={onChange} />)
    await user.click(screen.getByLabelText('X'))
    expect(onChange).toHaveBeenCalled()
  })

  it('should be disabled when isDisabled is set', () => {
    render(<CheckboxField label="Locked" isDisabled />)
    expect(screen.getByLabelText('Locked')).toBeDisabled()
  })

  it('should match snapshot', () => {
    const { container } = render(<CheckboxField label="Snap" helper="H" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
