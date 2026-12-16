import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Select } from './select'

describe('Select', () => {
  it('should render the placeholder as the first option', () => {
    render(
      <Select placeholder="Choose" aria-label="Choose">
        <option value="a">A</option>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toHaveDisplayValue('Choose')
  })

  it('should fire onChange when value changes', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <Select aria-label="Plan" onChange={onChange} defaultValue="a">
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    )
    await user.selectOptions(screen.getByLabelText('Plan'), 'b')
    expect(onChange).toHaveBeenCalled()
  })

  it('should be disabled when isDisabled is set', () => {
    render(
      <Select isDisabled aria-label="Locked">
        <option value="a">A</option>
      </Select>,
    )
    expect(screen.getByLabelText('Locked')).toBeDisabled()
  })

  it('should forward a ref to the select element', () => {
    const ref = createRef<HTMLSelectElement>()
    render(
      <Select ref={ref} aria-label="Ref">
        <option value="a">A</option>
      </Select>,
    )
    expect(ref.current).toBeInstanceOf(HTMLSelectElement)
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Select placeholder="snap" aria-label="x">
        <option value="a">A</option>
      </Select>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
