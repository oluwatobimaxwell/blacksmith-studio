import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { PinInput, PinInputField } from './pin-input'

describe('PinInput', () => {
  it('should render the requested number of cells', () => {
    render(
      <PinInput>
        <PinInputField data-testid="cell-0" />
        <PinInputField data-testid="cell-1" />
        <PinInputField data-testid="cell-2" />
        <PinInputField data-testid="cell-3" />
      </PinInput>,
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(4)
  })

  it('should fire onChange as the user types', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <PinInput onChange={onChange}>
        <PinInputField />
        <PinInputField />
        <PinInputField />
      </PinInput>,
    )
    await user.type(screen.getAllByRole('textbox')[0]!, '1')
    expect(onChange).toHaveBeenCalled()
  })

  it('should fire onComplete when all cells are filled', async () => {
    const onComplete = vi.fn()
    const { user } = render(
      <PinInput onComplete={onComplete}>
        <PinInputField />
        <PinInputField />
      </PinInput>,
    )
    const fields = screen.getAllByRole('textbox')
    await user.type(fields[0]!, '1')
    await user.type(fields[1]!, '2')
    expect(onComplete).toHaveBeenCalledWith('12')
  })

  it('should disable all cells when isDisabled is set', () => {
    render(
      <PinInput isDisabled>
        <PinInputField />
        <PinInputField />
      </PinInput>,
    )
    screen.getAllByRole('textbox').forEach((el) => expect(el).toBeDisabled())
  })

  it('should match snapshot', () => {
    const { container } = render(
      <PinInput>
        <PinInputField />
        <PinInputField />
      </PinInput>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
