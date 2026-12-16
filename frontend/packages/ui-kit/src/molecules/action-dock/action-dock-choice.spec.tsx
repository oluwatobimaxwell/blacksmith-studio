import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { Monitor, Smartphone } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { ActionDockChoice } from './action-dock-choice'
import { dockIcon } from './dock-icon'

const options = [
  { value: 'desktop', label: 'Desktop', icon: dockIcon(Monitor) },
  { value: 'phone', label: 'Phone', icon: dockIcon(Smartphone) },
] as const

describe('ActionDockChoice', () => {
  it('should show the current choice and offer every one when opened', async () => {
    const onChange = vi.fn()
    render(<ActionDockChoice options={options} value="desktop" onChange={onChange} ariaLabel="Screen" />)

    await userEvent.click(screen.getByRole('button', { name: 'Screen: Desktop' }))
    expect(await screen.findByRole('button', { name: 'Desktop' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Phone' }))

    expect(onChange).toHaveBeenCalledWith('phone')
  })
})
