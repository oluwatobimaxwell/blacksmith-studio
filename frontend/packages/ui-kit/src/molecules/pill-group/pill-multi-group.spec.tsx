import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { PillMultiGroup } from './pill-multi-group'

const OPTIONS = [
  { value: 'backend', label: 'Backend' },
  { value: 'sre', label: 'Site reliability' },
]

describe('PillMultiGroup', () => {
  it('should add a choice to those already on', async () => {
    const onChange = vi.fn()
    render(<PillMultiGroup options={OPTIONS} value={['backend']} onChange={onChange} ariaLabel="Specialization" />)

    await userEvent.click(screen.getByRole('button', { name: 'Site reliability' }))

    expect(onChange).toHaveBeenCalledWith(['backend', 'sre'])
  })

  it('should take a choice off when it is tapped again', async () => {
    const onChange = vi.fn()
    render(<PillMultiGroup options={OPTIONS} value={['backend', 'sre']} onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'Backend' }))

    expect(onChange).toHaveBeenCalledWith(['sre'])
  })

  it('should clear every choice from the any pill, on while nothing is picked', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<PillMultiGroup options={OPTIONS} value={[]} onChange={onChange} anyLabel="Any" />)
    expect(screen.getByRole('button', { name: 'Any' })).toHaveAttribute('aria-pressed', 'true')

    rerender(<PillMultiGroup options={OPTIONS} value={['sre']} onChange={onChange} anyLabel="Any" />)
    await userEvent.click(screen.getByRole('button', { name: 'Any' }))

    expect(onChange).toHaveBeenCalledWith([])
  })
})
