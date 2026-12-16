import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { ProfileModal } from './profile-modal'

function show(over: Partial<Parameters<typeof ProfileModal>[0]> = {}) {
  const onClose = vi.fn()
  render(
    <ProfileModal
      isOpen
      onClose={onClose}
      person={{ name: 'Adaeze Okafor' }}
      subtitle="Engineering Manager · Leadership"
      message="Welcome in. Ping me anytime."
      {...over}
    />,
  )
  return onClose
}

describe('ProfileModal', () => {
  it('should put the person first: name, role and what they say', () => {
    show({ nameAside: 'she/her', note: 'They set direction.' })

    expect(screen.getByRole('heading', { name: 'Adaeze Okafor' })).toBeInTheDocument()
    expect(screen.getByText('she/her')).toBeInTheDocument()
    expect(screen.getByText('Engineering Manager · Leadership')).toBeInTheDocument()
    expect(screen.getByText('Welcome in. Ping me anytime.')).toBeInTheDocument()
    expect(screen.getByText('They set direction.')).toBeInTheDocument()
  })

  it('should carry a label on the band and actions in the footer', () => {
    show({ eyebrow: 'Run it again?', footer: <button type="button">Run again</button> })

    expect(screen.getByText('Run it again?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument()
  })

  it('should close from its close button', () => {
    const onClose = show()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalled()
  })
})
