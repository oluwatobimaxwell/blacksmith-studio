import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import {
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
} from './number-input'

function Harness({ onChange, ...rest }: { onChange?: (s: string, n: number) => void } & Record<string, unknown>) {
  return (
    <NumberInput onChange={onChange} {...rest}>
      <NumberInputField aria-label="Quantity" />
      <NumberInputStepper>
        <NumberIncrementStepper data-testid="up" />
        <NumberDecrementStepper data-testid="down" />
      </NumberInputStepper>
    </NumberInput>
  )
}

describe('NumberInput', () => {
  it('should render the field with the default value', () => {
    render(<Harness defaultValue={5} />)
    expect(screen.getByLabelText('Quantity')).toHaveValue('5')
  })

  it('should fire onChange when the value increments', async () => {
    const onChange = vi.fn()
    const { user } = render(<Harness onChange={onChange} defaultValue={1} />)
    await user.click(screen.getByTestId('up'))
    expect(onChange).toHaveBeenCalled()
  })

  it('should respect min boundary', async () => {
    const { user } = render(<Harness defaultValue={0} min={0} />)
    await user.click(screen.getByTestId('down'))
    expect(screen.getByLabelText('Quantity')).toHaveValue('0')
  })

  it('should be disabled when isDisabled is set', () => {
    render(<Harness isDisabled defaultValue={1} />)
    expect(screen.getByLabelText('Quantity')).toBeDisabled()
  })

  it('should match snapshot', () => {
    const { container } = render(<Harness defaultValue={1} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
