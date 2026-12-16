import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Switch } from './switch'

describe('Switch', () => {
  it('should render with the role of switch', () => {
    render(<Switch aria-label="Toggle" />)
    expect(screen.getByRole('checkbox', { name: 'Toggle' })).toBeInTheDocument()
  })

  it('should reflect checked state when controlled', () => {
    render(<Switch isChecked aria-label="On" onChange={() => {}} />)
    expect(screen.getByLabelText('On')).toBeChecked()
  })

  it('should fire onChange when clicked', async () => {
    const onChange = vi.fn()
    const { user } = render(<Switch onChange={onChange} aria-label="X" />)
    await user.click(screen.getByLabelText('X'))
    expect(onChange).toHaveBeenCalled()
  })

  it('should not fire onChange when disabled', async () => {
    const onChange = vi.fn()
    const { user } = render(<Switch isDisabled onChange={onChange} aria-label="Locked" />)
    await user.click(screen.getByLabelText('Locked'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<Switch aria-label="snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
