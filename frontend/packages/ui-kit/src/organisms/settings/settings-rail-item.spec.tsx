import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Settings } from 'lucide-react'
import { SettingsRailItem } from './settings-rail-item'

describe('SettingsRailItem', () => {
  it('should render a link pointing at href in link mode', () => {
    render(<SettingsRailItem label="General" icon={Settings} href="/general" />)
    expect(screen.getByRole('link', { name: 'General' })).toHaveAttribute('href', '/general')
  })

  it('should render a button in action mode', () => {
    render(<SettingsRailItem label="Move tasks" icon={Settings} onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Move tasks' })).toBeInTheDocument()
  })

  it('should expose the label via aria-label so it survives the icon-only collapse', () => {
    render(<SettingsRailItem label="General" icon={Settings} href="/general" />)
    expect(screen.getByRole('link', { name: 'General' })).toHaveAttribute('aria-label', 'General')
  })

  it('should fire onClick when the action item is clicked', async () => {
    const onClick = vi.fn()
    const { user } = render(<SettingsRailItem label="Move tasks" icon={Settings} onClick={onClick} />)
    await user.click(screen.getByRole('button', { name: 'Move tasks' }))
    expect(onClick).toHaveBeenCalled()
  })
})
