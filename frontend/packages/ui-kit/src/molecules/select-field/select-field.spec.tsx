import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@blacksmith/test-utils'
import { SelectField } from './select-field'

describe('SelectField', () => {
  it('should render label, select, and helper text together', () => {
    render(
      <SelectField label="Country" helper="Pick one">
        <option value="us">United States</option>
      </SelectField>,
    )
    expect(screen.getByText('Country')).toBeInTheDocument()
    expect(screen.getByLabelText('Country')).toBeInTheDocument()
    expect(screen.getByText('Pick one')).toBeInTheDocument()
  })

  it('should show error instead of helper when error is set', () => {
    render(
      <SelectField label="Country" helper="Helper" error="Required">
        <option value="us">US</option>
      </SelectField>,
    )
    expect(screen.getByText('Required')).toBeInTheDocument()
    expect(screen.queryByText('Helper')).not.toBeInTheDocument()
  })

  it('should fire onChange when selection changes', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <SelectField label="Plan" onChange={onChange} defaultValue="a">
        <option value="a">A</option>
        <option value="b">B</option>
      </SelectField>,
    )
    await user.selectOptions(screen.getByLabelText('Plan'), 'b')
    expect(onChange).toHaveBeenCalled()
  })

  it('should forward a ref to the select element', () => {
    const ref = createRef<HTMLSelectElement>()
    render(
      <SelectField ref={ref} label="Ref">
        <option value="a">A</option>
      </SelectField>,
    )
    expect(ref.current).toBeInstanceOf(HTMLSelectElement)
  })

  it('should match snapshot', () => {
    const { container } = render(
      <SelectField label="L" helper="H">
        <option value="a">A</option>
      </SelectField>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })

  it('should pick from the switcher and tell the form through the select underneath', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <SelectField label="Plan" onChange={onChange} defaultValue="a">
        <option value="a">Starter</option>
        <option value="b">Growth</option>
      </SelectField>,
    )

    await user.click(screen.getByRole('button', { name: 'Plan, Starter' }))
    expect(screen.queryByPlaceholderText('Find…')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Growth' }))

    expect(screen.getByLabelText('Plan')).toHaveValue('b')
    expect(onChange).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Plan, Growth' })).toBeInTheDocument()
  })

  it('should offer a search once the list is long, or when asked', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ value: `c${i}`, label: `Choice ${i}` }))
    const { user } = render(
      <>
        <SelectField label="Long" options={many} placeholder="Pick" />
        <SelectField label="Short" isSearchable searchPlaceholder="Search short">
          <option value="a">A</option>
        </SelectField>
      </>,
    )

    await user.click(screen.getByRole('button', { name: 'Long, Pick' }))
    await user.type(screen.getByPlaceholderText('Find…'), 'Choice 11')
    expect(screen.queryByRole('button', { name: 'Choice 3' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Choice 11' }))
    expect(screen.getByRole('button', { name: 'Long, Choice 11' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Short, A' }))
    expect(screen.getByPlaceholderText('Search short')).toBeInTheDocument()
  })

  it('should show a value a form sets through the ref, as a reset does', async () => {
    const ref = createRef<HTMLSelectElement>()
    render(
      <SelectField label="Plan" ref={ref} defaultValue="a">
        <option value="a">Starter</option>
        <option value="b">Growth</option>
      </SelectField>,
    )

    act(() => {
      ref.current!.value = 'b'
    })

    expect(screen.getByRole('button', { name: 'Plan, Growth' })).toBeInTheDocument()
  })
})
