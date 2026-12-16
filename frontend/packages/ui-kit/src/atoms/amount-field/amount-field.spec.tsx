import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { AmountField } from './amount-field'

describe('AmountField', () => {
  it('should group the amount for reading, with its symbol before it', () => {
    render(<AmountField label="From" symbol="₦" value={12000000} onChange={vi.fn()} />)

    expect(screen.getByLabelText('From')).toHaveValue('12,000,000')
    expect(screen.getByText('₦')).toBeInTheDocument()
  })

  it('should take it plain while typed, report the number, and treat empty as no amount', async () => {
    const onChange = vi.fn()
    render(<AmountField label="From" value={null} onChange={onChange} />)

    await userEvent.type(screen.getByLabelText('From'), '1,5x00')
    expect(screen.getByLabelText('From')).toHaveValue('1500')
    expect(onChange).toHaveBeenLastCalledWith(1500)

    await userEvent.clear(screen.getByLabelText('From'))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})
