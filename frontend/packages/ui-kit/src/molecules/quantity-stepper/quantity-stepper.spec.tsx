import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { QuantityStepper } from './quantity-stepper'

describe('QuantityStepper', () => {
  it('should step the count up and down', async () => {
    const onChange = vi.fn()
    const { user } = render(<QuantityStepper label="Seats" value={3} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Increase seats' }))
    await user.click(screen.getByRole('button', { name: 'Decrease seats' }))

    expect(onChange).toHaveBeenNthCalledWith(1, '4', 4)
    expect(onChange).toHaveBeenNthCalledWith(2, '2', 2)
  })

  it('should not step past its bounds', () => {
    render(<QuantityStepper label="Seats" value={1} min={1} max={1} onChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Decrease seats' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Increase seats' })).toBeDisabled()
  })

  it('should name what is counted beside the count', () => {
    render(<QuantityStepper label="Seats" value={2} unit="seats" onChange={vi.fn()} />)

    expect(screen.getByText('seats')).toBeInTheDocument()
  })

  it('should let the count be typed', async () => {
    const onChange = vi.fn()
    const { user } = render(<QuantityStepper label="Seats" value="" onChange={onChange} />)

    await user.type(screen.getByRole('spinbutton', { name: 'Seats' }), '7')

    expect(onChange).toHaveBeenLastCalledWith('7', 7)
  })
})
