import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { PinField } from './pin-field'

describe('PinField', () => {
  it('should render the default 6 cells when length is omitted', () => {
    render(<PinField label="Code" />)
    expect(screen.getAllByRole('textbox')).toHaveLength(6)
  })

  it('should render custom length when length prop is set', () => {
    render(<PinField label="PIN" length={4} />)
    expect(screen.getAllByRole('textbox')).toHaveLength(4)
  })

  it('should show error and hide helper when error is set', () => {
    render(<PinField label="Code" helper="H" error="Wrong" />)
    expect(screen.getByText('Wrong')).toBeInTheDocument()
    expect(screen.queryByText('H')).not.toBeInTheDocument()
  })

  it('should fire onComplete when all cells are filled', async () => {
    const onComplete = vi.fn()
    const { user } = render(<PinField label="C" length={3} onComplete={onComplete} />)
    const fields = screen.getAllByRole('textbox')
    await user.type(fields[0]!, '1')
    await user.type(fields[1]!, '2')
    await user.type(fields[2]!, '3')
    expect(onComplete).toHaveBeenCalledWith('123')
  })

  it('should match snapshot', () => {
    const { container } = render(<PinField label="Snap" helper="H" length={4} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
