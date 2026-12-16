import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Settings } from 'lucide-react'
import { SettingsModal } from './settings-modal'
import type { SettingsRailProps } from './settings-rail'

const rail: SettingsRailProps = {
  entries: [{ slug: 'general', label: 'General', icon: Settings, href: '/general' }],
}

describe('SettingsModal', () => {
  it('should not render the rail or content when isOpen is false', () => {
    render(
      <SettingsModal isOpen={false} onClose={vi.fn()} rail={rail}>
        <div>Section</div>
      </SettingsModal>,
    )
    expect(screen.queryByText('Section')).not.toBeInTheDocument()
  })

  it('should render the rail entries and section content when open', () => {
    render(
      <SettingsModal isOpen onClose={vi.fn()} rail={rail}>
        <div>Section</div>
      </SettingsModal>,
    )
    expect(screen.getByText('General')).toBeInTheDocument()
    expect(screen.getByText('Section')).toBeInTheDocument()
  })

  it('should render a close button by default', () => {
    render(
      <SettingsModal isOpen onClose={vi.fn()} rail={rail}>
        <div>Section</div>
      </SettingsModal>,
    )
    expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument()
  })

  it('should fire onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(
      <SettingsModal isOpen onClose={onClose} rail={rail}>
        <div>Section</div>
      </SettingsModal>,
    )
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
