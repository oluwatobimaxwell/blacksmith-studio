import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NumberField } from './number-field'

describe('NumberField', () => {
  it('should render label, field, and helper text together', () => {
    render(<NumberField label="Quantity" helper="Items per order" defaultValue={1} />)
    expect(screen.getByText('Quantity')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity')).toHaveValue('1')
    expect(screen.getByText('Items per order')).toBeInTheDocument()
  })

  it('should show error and hide helper when error is set', () => {
    render(<NumberField label="Q" helper="H" error="Required" defaultValue={0} />)
    expect(screen.getByText('Required')).toBeInTheDocument()
    expect(screen.queryByText('H')).not.toBeInTheDocument()
  })

  it('should fire onChange when the user types', async () => {
    const onChange = vi.fn()
    const { user } = render(<NumberField label="Q" onChange={onChange} defaultValue={1} />)
    await user.type(screen.getByLabelText('Q'), '2')
    expect(onChange).toHaveBeenCalled()
  })

  it('should be disabled when isDisabled is set', () => {
    render(<NumberField label="Q" defaultValue={1} isDisabled />)
    expect(screen.getByLabelText('Q')).toBeDisabled()
  })

  it('should match snapshot', () => {
    const { container } = render(<NumberField label="Snap" helper="H" defaultValue={1} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
