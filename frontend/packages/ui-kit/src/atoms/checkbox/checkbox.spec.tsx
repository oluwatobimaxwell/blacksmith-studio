import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Checkbox } from './checkbox'

describe('Checkbox', () => {
  it('should render the children as the inline label', () => {
    render(<Checkbox>I agree</Checkbox>)
    expect(screen.getByLabelText('I agree')).toBeInTheDocument()
  })

  it('should fire onChange when toggled', async () => {
    const onChange = vi.fn()
    const { user } = render(<Checkbox onChange={onChange}>X</Checkbox>)
    await user.click(screen.getByLabelText('X'))
    expect(onChange).toHaveBeenCalled()
  })

  it('should reflect checked state when controlled', () => {
    render(
      <Checkbox isChecked onChange={() => {}}>
        Checked
      </Checkbox>,
    )
    expect(screen.getByLabelText('Checked')).toBeChecked()
  })

  it('should not fire onChange when disabled', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <Checkbox isDisabled onChange={onChange}>
        Locked
      </Checkbox>,
    )
    await user.click(screen.getByLabelText('Locked'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<Checkbox>Snap</Checkbox>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
