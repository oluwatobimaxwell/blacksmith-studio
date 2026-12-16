import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Radio, RadioGroup } from './radio'

describe('Radio', () => {
  it('should render multiple radios in a group', () => {
    render(
      <RadioGroup>
        <Radio value="a">Option A</Radio>
        <Radio value="b">Option B</Radio>
      </RadioGroup>,
    )
    expect(screen.getByLabelText('Option A')).toBeInTheDocument()
    expect(screen.getByLabelText('Option B')).toBeInTheDocument()
  })

  it('should reflect the controlled value', () => {
    render(
      <RadioGroup value="b" onChange={() => {}}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>,
    )
    expect(screen.getByLabelText('B')).toBeChecked()
    expect(screen.getByLabelText('A')).not.toBeChecked()
  })

  it('should fire onChange with the selected value', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <RadioGroup onChange={onChange}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>,
    )
    await user.click(screen.getByLabelText('B'))
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('should not fire onChange when disabled', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <RadioGroup onChange={onChange}>
        <Radio value="a" isDisabled>
          A
        </Radio>
      </RadioGroup>,
    )
    await user.click(screen.getByLabelText('A'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <RadioGroup>
        <Radio value="a">Snap</Radio>
      </RadioGroup>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
