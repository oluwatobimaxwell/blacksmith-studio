import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { SnipSetupDrawer } from '../components/view/snip-setup-drawer'
import type { SnipSetup } from '../hooks/use-snip-setup'

function setup(over: Partial<SnipSetup> = {}): SnipSetup {
  return {
    isOpen: true,
    open: vi.fn(),
    close: vi.fn(),
    prompt: 'Add our design review script',
    origin: 'https://studio.example.com',
    teammateName: 'Maya',
    ask: vi.fn(),
    isAsking: false,
    ...over,
  }
}

describe('SnipSetupDrawer', () => {
  it('should give the script tag for this studio, to copy', () => {
    render(<SnipSetupDrawer setup={setup()} />)

    expect(screen.getByText('<script src="https://studio.example.com/snip.js" async></script>')).toBeInTheDocument()
  })

  it('should ask the teammate to set it up', async () => {
    const ask = vi.fn()
    render(<SnipSetupDrawer setup={setup({ ask })} />)

    await userEvent.click(screen.getByRole('button', { name: 'Ask Maya to set it up' }))

    expect(ask).toHaveBeenCalled()
  })

  it('should offer only the prompt to copy to someone who cannot chat with the teammate', () => {
    render(<SnipSetupDrawer setup={setup({ teammateName: null })} />)

    expect(screen.queryByRole('button', { name: /Ask/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Copy a prompt/ })).toBeInTheDocument()
  })
})
