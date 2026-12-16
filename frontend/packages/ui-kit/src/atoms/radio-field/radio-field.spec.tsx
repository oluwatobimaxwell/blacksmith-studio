import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { RadioField } from './radio-field'

const PLAN_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team' },
]

describe('RadioField', () => {
  it('should render label and all options', () => {
    render(<RadioField label="Plan" options={PLAN_OPTIONS} />)
    expect(screen.getByText('Plan')).toBeInTheDocument()
    PLAN_OPTIONS.forEach((opt) => {
      expect(screen.getByLabelText(opt.label)).toBeInTheDocument()
    })
  })

  it('should fire onChange with the selected value', async () => {
    const onChange = vi.fn()
    const { user } = render(<RadioField label="Plan" options={PLAN_OPTIONS} onChange={onChange} />)
    await user.click(screen.getByLabelText('Pro'))
    expect(onChange).toHaveBeenCalledWith('pro')
  })

  it('should reflect the defaultValue', () => {
    render(<RadioField label="Plan" options={PLAN_OPTIONS} defaultValue="team" />)
    expect(screen.getByLabelText('Team')).toBeChecked()
  })

  it('should show error and hide helper when error is set', () => {
    render(<RadioField label="Plan" options={PLAN_OPTIONS} helper="Helper" error="Pick one" />)
    expect(screen.getByText('Pick one')).toBeInTheDocument()
    expect(screen.queryByText('Helper')).not.toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<RadioField label="Snap" options={PLAN_OPTIONS} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
