import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SearchInput } from './search-input'

function ControlledHarness({ initial = '', onClear }: { initial?: string; onClear?: () => void }) {
  const [value, setValue] = useState(initial)
  return (
    <SearchInput
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onClear={
        onClear
          ? () => {
              setValue('')
              onClear()
            }
          : undefined
      }
      aria-label="Search"
    />
  )
}

describe('SearchInput', () => {
  it('should render an input with the given placeholder', () => {
    render(<SearchInput placeholder="Search projects..." />)
    expect(screen.getByPlaceholderText('Search projects...')).toBeInTheDocument()
  })

  it('should fire onChange as the user types', async () => {
    const onChange = vi.fn()
    const { user } = render(<SearchInput onChange={onChange} aria-label="Search" />)
    await user.type(screen.getByLabelText('Search'), 'hi')
    expect(onChange).toHaveBeenCalled()
  })

  it('should not show the clear button when value is empty', () => {
    render(<ControlledHarness onClear={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })

  it('should show the clear button only when value is present and onClear is provided', () => {
    render(<ControlledHarness initial="abc" onClear={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument()
  })

  it('should fire onClear when clear button is clicked', async () => {
    const onClear = vi.fn()
    const { user } = render(<ControlledHarness initial="abc" onClear={onClear} />)
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(onClear).toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<SearchInput placeholder="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })

  it('should size the group rather than the field', () => {
    /** A width used to land on the inner input while the group around
     *  it stayed full width — which wraps the box onto its own line
     *  and strands the clear button, positioned against the group, at
     *  the far end of the row. */
    const { container } = render(<SearchInput value="" onChange={() => {}} maxW="220px" aria-label="s" />)

    const group = container.querySelector('.chakra-input__group')!
    const field = container.querySelector('input')!

    expect(getComputedStyle(group).maxWidth).toBe('220px')
    expect(getComputedStyle(field).maxWidth).not.toBe('220px')
  })
})
